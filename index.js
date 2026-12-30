const express = require('express');
const compression = require('compression');

const pans = require('./pans.js');
const categoriasCafeteria = require('./categoriasCafeteria.js');
const postsInstagram = require('./postsInstagram.js');

const app = express();
const port = process.env.PORT || 3000;

// Pages and the data each one needs. The route is /<page>, except home (/).
const pages = {
    'qui-som': {},
    'pans': pans,
    'panologia': {},
    'disponibilitat': {},
    'cafeteria': categoriasCafeteria,
    'instagram': postsInstagram,
    'on-trobarnos': {},
    'on-mes-trobarnos': {},
};

app.set('view engine', 'ejs');

app.use(compression());
app.use(express.static(__dirname + '/public', { maxAge: '7d' }));

app.get('/', (req, res) => {
    res.render('layout', { page: 'home', data: {} });
});

for (const [page, data] of Object.entries(pages)) {
    app.get(`/${page}`, (req, res) => {
        res.render('layout', { page, data });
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
