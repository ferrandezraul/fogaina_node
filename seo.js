const business = require('./business.js');
const categoriasCafeteria = require('./categoriasCafeteria.js');

const SITE_NAME = business.name;

// <title>, description and <h1> of every page. The route is /<page> (home is /).
const pageMeta = {
    'home': {
        title: 'La Fogaina | Forn de pa de llenya i cafeteria a Olot i Les Preses',
        description: 'Forn de pa artesà amb massa mare i cafeteria a la Garrotxa. Pa i Obrador a Olot, Pa i Cafè a Les Preses. Consulta els horaris i on trobar-nos.',
        h1: 'La Fogaina, forn de pa i cafeteria a la Garrotxa',
    },
    'qui-som': {
        title: 'Qui som | La Fogaina',
        description: "Coneix la història de La Fogaina, un forn de pa de llenya i cafeteria familiar a la Vall d'en Bas (Garrotxa) des del 2011.",
        h1: 'Qui som',
    },
    'pans': {
        title: 'Els nostres pans | La Fogaina',
        description: 'Descobreix els pans de La Fogaina: soca, pagès, pa de coca, baguette, rústic i molts més, elaborats amb massa mare.',
        h1: 'Els nostres pans',
    },
    'panologia': {
        title: 'Panologia: com fem el pa | La Fogaina',
        description: 'Farines i mòltes, massa mare, fermentació i forn: així elaborem el pa a La Fogaina.',
        h1: 'Panologia',
    },
    'disponibilitat': {
        title: 'Disponibilitat dels pans cada dia | La Fogaina',
        description: 'Quins pans fem cada dia de la setmana a La Fogaina, de dilluns a dissabte.',
        h1: 'Disponibilitat dels pans',
    },
    'cafeteria': {
        title: 'Cafeteria: cafès, entrepans, dolços i cerveses | La Fogaina',
        description: 'La carta del Pa i Cafè de Les Preses: cafès, tes, entrepans amb els nostres pans, dolços i cerveses artesanes.',
        h1: 'Cafeteria',
    },
    'instagram': {
        title: 'Instagram | La Fogaina',
        description: 'Les últimes publicacions de La Fogaina a Instagram (@fornlafogaina).',
        h1: 'Instagram',
    },
    'on-trobarnos': {
        title: 'On trobar-nos i horaris | La Fogaina',
        description: 'Horaris, adreces i telèfons de La Fogaina Pa i Obrador (Olot) i Pa i Cafè (Les Preses).',
        h1: 'On trobar-nos i horaris',
    },
    'on-mes-trobarnos': {
        title: 'On més trobar-nos | La Fogaina',
        description: 'Botigues, cooperatives i restaurants on podeu trobar els productes de La Fogaina.',
        h1: 'On més trobar-nos',
    },
};

const pathOf = (page) => (page === 'home' ? '/' : `/${page}`);

function metaFor(page) {
    const meta = pageMeta[page];
    if (!meta) {
        return { title: `Pàgina no trobada | ${SITE_NAME}`, description: '', h1: 'Pàgina no trobada', noindex: true };
    }
    return {
        ...meta,
        canonical: business.url + pathOf(page),
        image: business.url + business.shareImage,
        noindex: false,
    };
}

// "8:30" -> "8:30h", "13:00" -> "13h"
function formatTime(time) {
    const [hours, minutes] = time.split(':');
    return minutes === '00' ? `${Number(hours)}h` : `${Number(hours)}:${minutes}h`;
}

const formatShift = (shift) => (shift ? `${formatTime(shift[0])}-${formatTime(shift[1])}` : 'Tancat');

const pad = (time) => time.padStart(5, '0'); // "8:30" -> "08:30"

// One OpeningHoursSpecification per distinct opens/closes pair, listing all its days.
function openingHoursSpecification(place) {
    const groups = new Map();
    place.hours.forEach((shifts, dayIndex) => {
        for (const shift of shifts.filter(Boolean)) {
            const key = `${shift[0]}-${shift[1]}`;
            if (!groups.has(key)) groups.set(key, { opens: pad(shift[0]), closes: pad(shift[1]), days: [] });
            groups.get(key).days.push(`https://schema.org/${business.days[dayIndex][1]}`);
        }
    });
    return [...groups.values()].map(({ opens, closes, days }) => ({
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: days,
        opens,
        closes,
    }));
}

const entityId = (place) => `${business.url}/#${place.id}`;

function localBusiness(place) {
    const entity = {
        '@type': place.schemaType,
        '@id': entityId(place),
        name: place.name,
        url: business.url + '/on-trobarnos#' + place.id,
        image: business.url + business.shareImage,
        logo: business.url + business.logo,
        email: business.email,
        telephone: '+34' + place.phones[0].replace(/\s/g, ''),
        address: {
            '@type': 'PostalAddress',
            streetAddress: place.street,
            postalCode: place.postalCode,
            addressLocality: place.city,
            addressRegion: place.region,
            addressCountry: 'ES',
        },
        geo: { '@type': 'GeoCoordinates', ...place.geo },
        openingHoursSpecification: openingHoursSpecification(place),
        sameAs: [business.instagram],
    };
    if (place.schemaType === 'CafeOrCoffeeShop') entity.hasMenu = `${business.url}/cafeteria`;
    return entity;
}

const organization = () => ({
    '@type': 'Organization',
    '@id': `${business.url}/#organization`,
    name: business.name,
    url: business.url,
    logo: business.url + business.logo,
    email: business.email,
    sameAs: [business.instagram],
});

// The café, with its menu sections (categories of /cafeteria).
function cafeWithMenu() {
    return {
        ...localBusiness(business.locations.cafe),
        hasMenu: {
            '@type': 'Menu',
            name: 'Carta de La Fogaina Pa i Cafè',
            url: `${business.url}/cafeteria`,
            hasMenuSection: Object.values(categoriasCafeteria).map(({ name, description }) => ({
                '@type': 'MenuSection',
                name,
                description,
            })),
        },
    };
}

// JSON-LD blocks (already serialized) for a page. "<" is escaped so the data can never close the <script>.
function jsonLdFor(page) {
    const graph = [];
    if (page === 'home' || page === 'on-trobarnos') {
        graph.push(organization(), localBusiness(business.locations.obrador), localBusiness(business.locations.cafe));
    }
    if (page === 'cafeteria') graph.push(cafeWithMenu());
    if (graph.length === 0) return [];
    return [JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')];
}

const robotsTxt = () => `User-agent: *\nAllow: /\n\nSitemap: ${business.url}/sitemap.xml\n`;

const sitemapXml = () => {
    const urls = Object.keys(pageMeta)
        .map((page) => `  <url><loc>${business.url}${pathOf(page)}</loc></url>`)
        .join('\n');
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
};

module.exports = { pageMeta, metaFor, jsonLdFor, formatShift, robotsTxt, sitemapXml, pathOf };
