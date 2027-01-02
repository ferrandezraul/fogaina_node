// Single source of truth for the business data. It feeds the footer, /on-trobarnos
// and the JSON-LD structured data, so they can never disagree.

// [catalan name, schema.org name]
const DAYS = [
    ['Dilluns', 'Monday'],
    ['Dimarts', 'Tuesday'],
    ['Dimecres', 'Wednesday'],
    ['Dijous', 'Thursday'],
    ['Divendres', 'Friday'],
    ['Dissabte', 'Saturday'],
    ['Diumenge', 'Sunday'],
];

// Opening hours: one entry per day (same order as DAYS), each with [morning, evening].
// A shift is ['open', 'close'] in 24h "H:MM", or null when closed.
const CLOSED = [null, null];

const cafeShifts = [['8:00', '13:00'], ['16:00', '20:00']];
const obradorWeekday = [['8:30', '13:00'], ['17:00', '20:00']];
const obradorMorningOnly = [['8:30', '13:00'], null];

module.exports = {
    name: 'La Fogaina',
    url: 'https://www.lafogaina.com',
    email: 'fornlafogaina@gmail.com',
    instagram: 'https://www.instagram.com/fornlafogaina/',
    logo: '/images/logo/new_logo.png',
    shareImage: '/images/slideshow/1000x400/IMG_2550.jpg',
    days: DAYS,
    locations: {
        obrador: {
            id: 'pa-i-obrador',
            name: 'La Fogaina Pa i Obrador',
            schemaType: 'Bakery',
            street: 'Carrer Verge del Carme 13',
            shortStreet: 'C/ Verge del Carme 13',
            postalCode: '17800',
            city: 'Olot',
            region: 'Girona',
            phones: ['621 20 58 06', '872 20 29 15'],
            geo: { latitude: 42.183413, longitude: 2.491903 },
            hours: [obradorMorningOnly, obradorWeekday, obradorWeekday, obradorWeekday, obradorWeekday, obradorMorningOnly, CLOSED],
            mapUrl: 'https://maps.google.com/maps?width=100%&height=600&hl=es&coord=42.183413, 2.491903&q=Verge%20del%20Carme%2C%2013%20Olot%2C%20Girona%2C%20Spain+(La%20Fogaina%20Pa%20i%20Obrador)&ie=UTF8&t=&z=15&iwloc=B&output=embed',
        },
        cafe: {
            id: 'pa-i-cafe',
            name: 'La Fogaina Pa i Cafè',
            schemaType: 'CafeOrCoffeeShop',
            street: 'Carrer Sant Sebastià 52',
            shortStreet: 'C/ Sant Sebastià 52',
            postalCode: '17178',
            city: 'Les Preses',
            region: 'Girona',
            phones: ['646 87 90 62'],
            geo: { latitude: 42.14616, longitude: 2.4581 },
            hours: [CLOSED, cafeShifts, cafeShifts, cafeShifts, cafeShifts, cafeShifts, CLOSED],
            mapUrl: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2958.192843809303!2d2.4581033154084873!3d42.14615995657543!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x12a534c9267799b7%3A0x1ca1e342e06d6353!2sLa+Fogaina!5e0!3m2!1ses!2ses!4v1467997119084',
        },
    },
};
