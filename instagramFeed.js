const fallbackPosts = require('./postsInstagram.js');

// With INSTAGRAM_USER_ID (system user token, Facebook Login for Business) the
// Facebook Graph API is used; without it, Instagram Login's /me endpoint.
function mediaUrl() {
    const userId = process.env.INSTAGRAM_USER_ID;
    return userId
        ? `https://graph.facebook.com/v27.0/${encodeURIComponent(userId)}/media`
        : 'https://graph.instagram.com/me/media';
}
const FIELDS = 'id,media_type,media_url,thumbnail_url,permalink,caption,timestamp';
// 12 fills whole rows in both grids of /instagram: 4 rows of 3 (desktop) and 6 rows of 2 (mobile).
// The home page takes the first 4 (mobile) or 3 (desktop).
const LIMIT = 12;
const CACHE_MS = 15 * 60 * 1000;

let cache = { posts: null, expires: 0 };

// The publisher's text without the trailing block of #hashtags (noise in a short preview).
// A single hashtag used as a word at the end of a sentence stays; a block on its own line or 2+ hashtags go.
function cleanCaption(caption) {
    const text = (caption || '').trim();
    const match = text.match(/(\s*)((?:#[\p{L}\p{N}_]+\s*)+)$/u);
    if (!match) return text;
    const hashtags = match[2].match(/#/g).length;
    return hashtags >= 2 || match[1].includes('\n') ? text.slice(0, match.index).trim() : text;
}

const dateFormat = new Intl.DateTimeFormat('ca-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Madrid' });

// "2025-03-12T10:00:00+0000" -> "12 de març del 2025" ('' if the date is missing or invalid)
function formatDate(timestamp) {
    const date = new Date(timestamp);
    return Number.isNaN(date.getTime()) ? '' : dateFormat.format(date);
}

async function fetchLatestPosts(token) {
    const url = `${mediaUrl()}?fields=${FIELDS}&limit=${LIMIT}&access_token=${encodeURIComponent(token)}`;
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) {
        throw new Error(`Instagram API responded ${response.status}`);
    }
    const { data } = await response.json();
    return data.map((post) => ({
        url: post.permalink,
        image: post.media_type === 'VIDEO' ? post.thumbnail_url : post.media_url,
        isVideo: post.media_type === 'VIDEO',
        isCarousel: post.media_type === 'CAROUSEL_ALBUM',
        caption: cleanCaption(post.caption),
        timestamp: post.timestamp,
        dateLabel: formatDate(post.timestamp),
    }));
}

// Returns { posts, live }. live=false means the static embeds are used as fallback.
async function getInstagramPosts() {
    const token = process.env.INSTAGRAM_TOKEN;
    if (!token) {
        return { posts: Object.values(fallbackPosts), live: false };
    }
    if (cache.posts && Date.now() < cache.expires) {
        return { posts: cache.posts, live: true };
    }
    try {
        cache = { posts: await fetchLatestPosts(token), expires: Date.now() + CACHE_MS };
        return { posts: cache.posts, live: true };
    } catch (err) {
        console.error('Instagram feed failed, using fallback:', err.message);
        // Keep serving the last good result if there is one.
        if (cache.posts) return { posts: cache.posts, live: true };
        return { posts: Object.values(fallbackPosts), live: false };
    }
}

module.exports = { getInstagramPosts, cleanCaption, formatDate };
