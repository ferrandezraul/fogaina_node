const express = require('express');
const compression = require('compression');

const pans = require('./pans.js');
const categoriasCafeteria = require('./categoriasCafeteria.js');
const { getInstagramPosts } = require('./instagramFeed.js');

const app = express();
app.locals.appVersion = require('./package.json').version;
const port = process.env.PORT || 3000;

// Pages and the data each one needs (an object, or an async function returning it).
// The route is /<page>, except home, which is served at /.
const pages = {
    'home': async () => {
        const feed = await getInstagramPosts();
        return { ...feed, posts: feed.posts.slice(0, 3) };
    },
    'qui-som': {},
    'pans': pans,
    'panologia': {},
    'disponibilitat': {},
    'cafeteria': categoriasCafeteria,
    'instagram': getInstagramPosts,
    'on-trobarnos': {},
    'on-mes-trobarnos': {},
};

app.set('view engine', 'ejs');

app.use(compression());
// Images rarely change: cache them for a week. CSS/JS keep a short cache so edits show up soon.
app.use(express.static(__dirname + '/public', {
    maxAge: '10m',
    setHeaders: (res, filePath) => {
        if (/\.(jpe?g|png|webp|svg|ico)$/i.test(filePath)) {
            res.setHeader('Cache-Control', 'public, max-age=604800');
        }
    },
}));

for (const [page, source] of Object.entries(pages)) {
    app.get(page === 'home' ? '/' : `/${page}`, async (req, res, next) => {
        try {
            const data = typeof source === 'function' ? await source() : source;
            res.render('layout', { page, data });
        } catch (err) {
            next(err);
        }
    });
}

app.use((req, res) => {
    res.status(404).render('layout', { page: 'not-found', data: {} });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).send('Error intern del servidor');
});

app.listen(port, () => {
    console.log(`Running on port ${port}`);
})
