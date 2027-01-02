# Node App 

Install node version specified in package.json with nvm.

Install dependencies:
```
npm install
```

Nodejs app with express and ejs.

Start app:
```
npm start
```

Call eslint to detect issues:
```
npm run lint
```

# Versioning
The version shown at the bottom right of every page comes from `version` in `package.json`. Bump it on every release, before deploying:
```
npm version patch --no-git-tag-version   # bug fixes: 2.0.0 -> 2.0.1 (use minor / major when it applies)
git commit -am "Release v<version>"
```
Drop `--no-git-tag-version` if you also want `npm version` to create the commit and the git tag.

# SEO
- `business.js`: single source for the business data (addresses, phones, opening hours, coordinates). It feeds the footer, `/on-trobarnos` and the JSON-LD. **Change the opening hours only there.**
- `seo.js`: `<title>`, description and `<h1>` of every page (`pageMeta`), JSON-LD (`Bakery` and `CafeOrCoffeeShop` with opening hours, `Menu` on `/cafeteria`), `robots.txt` and `sitemap.xml`. A new page needs an entry in `pageMeta`, otherwise it is not in the sitemap.
- The canonical domain is `https://www.lafogaina.com` (set in `business.js`).
- `npm test` runs `scripts/check-seo.js`, a quick check of the titles, hours, JSON-LD and sitemap.
- After deploying: verify the domain in [Google Search Console](https://search.google.com/search-console) (TXT record in GoDaddy), submit `https://www.lafogaina.com/sitemap.xml` and test the pages with the [Rich Results Test](https://search.google.com/test/rich-results). The biggest local SEO factor is the Google Business Profile of both locations: keep its name, address, phone and hours identical to the website.

# Images
Bread photos (`public/images/pans`), home slideshow photos (`public/images/slideshow/1000x400`) and team photos (`public/images/slideshow/1000x600workers`) are served as WebP with a JPG fallback (`<picture>`). After adding or replacing a photo (JPG, max 1000 px wide), generate the WebP variants, otherwise the page shows a broken image:
```
pip install Pillow
python3 scripts/make-webp.py
```
The script creates `<name>-500.webp` / `<name>-900.webp` (pans) and `<name>-600.webp` / `<name>-1000.webp` (home and team slideshow), and skips files that are already up to date. Commit the generated files.

# Instagram feed (`/instagram`)
The page shows the latest posts of the Instagram account `fornlafogaina`, read from the Instagram API.

Create a `.env` file in the project root by copying the template (`.env` is git-ignored; `npm start` loads it automatically):
```
cp .env_template .env
```
and fill in at least:
```
INSTAGRAM_TOKEN=<system user access token>
INSTAGRAM_USER_ID=<Instagram account id>
```
Both variables are needed. In production (AWS Lambda) set them as environment variables of the function.

If `INSTAGRAM_TOKEN` is missing or the API call fails, the page falls back to the fixed posts in `postsInstagram.js` (shown as Instagram embeds), so it never breaks.

## How it is set up
- `instagramFeed.js` calls `https://graph.facebook.com/v27.0/<INSTAGRAM_USER_ID>/media` and keeps the result in memory for 15 minutes to avoid calling the API on every visit. Without `INSTAGRAM_USER_ID` it uses `https://graph.instagram.com/me/media` (Instagram Login tokens).
- **Refresh:** the feed is refreshed every **15 minutes** (`CACHE_MS` in `instagramFeed.js`), so a new Instagram post can take up to 15 minutes to show up. Each Lambda instance keeps its own cache, and a cold start empties it. If Instagram fails, the last good result keeps being served (its image links expire after a while). `/instagram` shows the latest 12 posts and the home page the latest 3 (4 on mobile).
- The token is a **system user** token of the Meta Business portfolio (never expires), with the permission `instagram_basic`. The Meta app `lafogaina` and the Instagram account are assigned to that system user with full control.
- To create a new token: [business.facebook.com](https://business.facebook.com) > Settings > Users > System users > select the user > *Generate token* (app `lafogaina`, expiration *Never*, permission `instagram_basic`). Meta shows the token only once.
- The Instagram account must be a professional account (Business or Creator) and public.

# Deployment to AWS
## Deploy script (`.deploy-to-aws.sh`)
The script builds the image, pushes it to ECR, updates the Lambda function code and its environment variables, and only then publishes a new version and points the alias (`LAMBDA_ALIAS`, `live`) to it. The public URL serves the alias, so without that last step the site keeps running the old version. It contains no secrets: everything comes from the `.env` file next to it (the same file used by the app; see `.env_template`):
```
AWS_REGION=eu-west-3
AWS_PROFILE=<aws cli profile of the account>
ECR_REPOSITORY=<ecr repository name>
LAMBDA_FUNCTION=<lambda function name>
LAMBDA_ALIAS=live
INSTAGRAM_TOKEN=<system user access token>
INSTAGRAM_USER_ID=<Instagram account id>
```
To deploy from another computer: clone the repo, copy `.env_template` to `.env`, fill it in, log in with the AWS profile (`aws sso login --profile <profile>`) and run:
```
./.deploy-to-aws.sh
```
It is a bash script: run it as `./.deploy-to-aws.sh` or `bash .deploy-to-aws.sh`, not with `sh` (on Ubuntu `sh` is dash and fails with "Bad substitution"). The script stops with a message if `.env` or any variable is missing. If the AWS SSO session of `AWS_PROFILE` is missing or expired, the script runs `aws sso login --profile <profile>` itself (it opens the browser) and continues. This only applies to SSO profiles.

The script is in the repository, so `git pull` is enough on the other computer (only `.env` has to be created by hand).

The image is tagged `<version in package.json>_<git commit>`, for example `2.2.0_512f33b` (semver's `2.2.0+512f33b`, with `_` because Docker tags do not allow `+`). The script **aborts if there are uncommitted changes** (new or modified files that git does not ignore), because the tag must say exactly which commit the image was built from. So the release steps are: bump the version (see *Versioning*), commit, and run the script.

## Manual steps

Guide from https://docs.aws.amazon.com/lambda/latest/dg/nodejs-image.html#nodejs-image-instructions

Install Docker. We use version 26.1.3:
https://docs.docker.com/engine/install/ubuntu/


Build docker image:
```
docker build --platform linux/amd64 -t fogaina:test .
```

Test the image locally. The image does not contain the `.env` file (it is excluded in `.dockerignore` so the token is never baked into the image), so pass it when running the container:
```
docker run -p 3000:3000 --env-file .env fogaina:test
```
Without `--env-file` the Instagram variables are empty and the app uses the fallback posts. In a `.env` used with `--env-file`, write the values without quotes (`INSTAGRAM_TOKEN=abc`), because Docker keeps the quotes as part of the value.

Check that the variables reach the container:
```
docker run --rm --env-file .env fogaina:test node -e "console.log(!!process.env.INSTAGRAM_TOKEN, process.env.INSTAGRAM_USER_ID)"
```

In AWS Lambda, set `INSTAGRAM_TOKEN` and `INSTAGRAM_USER_ID` in the function configuration (Configuration > Environment variables), or with:
```
aws lambda update-function-configuration --function-name fogaina --environment "Variables={INSTAGRAM_TOKEN=<token>,INSTAGRAM_USER_ID=<id>}"
```

Login to your AWS console or AWS Acces Portal.

Then update yor local aws credentials having an active AWS access portal session opened in your browser:
```
aws configure sso 
```

Then, you do not need to use or update your .aws/credentials file with the info you see in your Access Keys from your AWS Access Portal.

**Use the profile indicated when command above finishes**:
```
aws s3 ls --profile AdministratorAccess-482107978951

aws ecr --profile fogaina get-login-password --region eu-west-3 | docker login --username AWS --password-stdin 482107978951.dkr.ecr.eu-west-3.amazonaws.com/fogaina
```

Update your docker image:
```
docker build --platform linux/amd64 -t fogainalambdafunction:latest .
```

Tag the docker image: 
```
docker tag fogainalambdafunction 482107978951.dkr.ecr.eu-west-3.amazonaws.com/fogainaappd13d92ef/fogainalambdafunctionf2811c79repo:fogainalambdafunction
```
Push to ECR:
```
docker push 482107978951.dkr.ecr.eu-west-3.amazonaws.com/fogainaappd13d92ef/fogainalambdafunctionf2811c79repo:fogainalambdafunction
```

Afterwards, go to your lambda function and update the image used to the last uploaded image above.

This is how to do it wwith cli:

Create lambda execution role and use it to create the lambda function.
Recuerda usar el --profile:
```
aws lambda --profile fogaina create-function --function-name fogaina --package-type Image --code ImageUri=482107978951.dkr.ecr.eu-west-3.amazonaws.com/fogainalambdafunction --role arn:aws:iam::482107978951:role/lambda_role
```


Lambda creada y puedo invocarla:
aws lambda --profile fogaina invoke --function-name fogaina response.json

# Convert images

Aumentar
```
convert IMG_1856.jpg -resize '1000x400' -gravity center -extent 1000x400  test.jpg
```

Disminuir
```
convert IMG_1856.png -resize '1920x1200^' -gravity center  -crop '1920x1200+0+0' test.png	
```

# Upgrade node version

Upgrade your node version with nvm and set it as default:
```
nvm list
nvm install 18.12.1
nvm alias default 18.12.1
```

Update the node engine in your package.json.
Remove your node_modules folder.
Run nvm install
In case of dependency errors, try to fix them one by one. 

Remember to check that the npm and the node version you use are compatible.

# Add closed due to vacation

Check github log "Add close due to holidays"
An easy way is to add at the end of your views/home.ejs file the following code (i.e. image with info):
```
<div style="margin-top: 15px;">
  <img src="images/slideshow/1000x400/vacances2023.jpg" class="d-block w-100" alt="...">
</div>
```