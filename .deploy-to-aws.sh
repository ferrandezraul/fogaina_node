#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="${SCRIPT_DIR}/.env"
cd "$SCRIPT_DIR"

if [[ ! -f "$ENV_FILE" ]]; then
    echo "Missing $ENV_FILE. Copy .env_template to .env and fill it in." >&2
    exit 1
fi

# Settings and secrets live in .env (git-ignored), not in this script.
source "$ENV_FILE"

: "${AWS_REGION:?Set AWS_REGION in .env}"
: "${AWS_PROFILE:?Set AWS_PROFILE in .env}"
: "${ECR_REPOSITORY:?Set ECR_REPOSITORY in .env}"
: "${LAMBDA_FUNCTION:?Set LAMBDA_FUNCTION in .env}"
: "${LAMBDA_ALIAS:?Set LAMBDA_ALIAS in .env}"
: "${INSTAGRAM_TOKEN:?Set INSTAGRAM_TOKEN in .env}"
: "${INSTAGRAM_USER_ID:?Set INSTAGRAM_USER_ID in .env}"

# The image tag says "built from this commit", so refuse to build with uncommitted changes.
# (Files ignored by git, like .env, do not count.)
if [[ -n "$(git status --porcelain)" ]]; then
    echo "There are uncommitted changes. Commit them before deploying:" >&2
    git status --short >&2
    exit 1
fi

# Image tag: <version in package.json>_<git commit>, e.g. 2.2.0_512f33b
APP_VERSION=$(sed -n 's/^  "version": "\(.*\)",$/\1/p' package.json | head -n 1)
: "${APP_VERSION:?Could not read the version from package.json}"
IMAGE_TAG="${APP_VERSION}_$(git rev-parse --short HEAD)"

# AWS SSO sessions expire after a few hours: if the session is not valid, log in again (opens the browser).
if ! AWS_ACCOUNT_ID=$(aws sts get-caller-identity \
        --profile "$AWS_PROFILE" \
        --query Account --output text 2>/dev/null); then
    echo "The AWS session for profile ${AWS_PROFILE} is missing or expired. Logging in..."
    aws sso login --profile "$AWS_PROFILE"
    AWS_ACCOUNT_ID=$(aws sts get-caller-identity \
        --profile "$AWS_PROFILE" \
        --query Account --output text)
fi


ECR_URI="${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/${ECR_REPOSITORY}"

echo "Building Docker image..."

docker build --platform linux/amd64 --provenance=false --sbom=false -t "${ECR_URI}:${IMAGE_TAG}" .

echo "Logging into ECR..."

aws ecr get-login-password \
    --region "$AWS_REGION" \
    --profile "$AWS_PROFILE" \
    | docker login \
        --username AWS \
        --password-stdin \
        "${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com"

echo "Pushing image..."

docker push "${ECR_URI}:${IMAGE_TAG}"

echo "Updating Lambda..."

aws lambda update-function-code \
    --function-name "$LAMBDA_FUNCTION" \
    --image-uri "${ECR_URI}:${IMAGE_TAG}" \
    --profile "$AWS_PROFILE" \
    --region "$AWS_REGION"

echo "Waiting for deployment..."

aws lambda wait function-updated-v2 \
    --function-name "$LAMBDA_FUNCTION" \
    --profile "$AWS_PROFILE" \
    --region "$AWS_REGION"

echo "Updating Lambda environment variables..."

aws lambda update-function-configuration \
    --function-name "$LAMBDA_FUNCTION" \
    --environment "Variables={INSTAGRAM_TOKEN=${INSTAGRAM_TOKEN},INSTAGRAM_USER_ID=${INSTAGRAM_USER_ID}}" \
    --profile "$AWS_PROFILE" \
    --region "$AWS_REGION" \
    > /dev/null  # the response echoes the environment variables, including the token

echo "Waiting for configuration update..."

aws lambda wait function-updated-v2 \
    --function-name "$LAMBDA_FUNCTION" \
    --profile "$AWS_PROFILE" \
    --region "$AWS_REGION"

# Publish only now, so the version includes the new code AND the environment variables.
echo "Publishing new version..."

VERSION=$(aws lambda publish-version \
    --function-name "$LAMBDA_FUNCTION" \
    --query Version --output text \
    --profile "$AWS_PROFILE" \
    --region "$AWS_REGION")

echo "Pointing alias ${LAMBDA_ALIAS} to version ${VERSION}..."

aws lambda update-alias \
    --function-name "$LAMBDA_FUNCTION" \
    --name "$LAMBDA_ALIAS" \
    --function-version "$VERSION" \
    --profile "$AWS_PROFILE" \
    --region "$AWS_REGION" \
    > /dev/null

echo "Deployment completed! Image ${IMAGE_TAG} is live as Lambda version ${VERSION}."