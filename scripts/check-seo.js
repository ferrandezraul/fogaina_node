// Self-check for the SEO helpers: node scripts/check-seo.js (also `npm test`).
const assert = require('assert');
const business = require('../business.js');
const seo = require('../seo.js');

// Titles and descriptions fit what Google shows in results.
for (const [page, meta] of Object.entries(seo.pageMeta)) {
    assert(meta.title.length <= 70, `${page}: title too long (${meta.title.length})`);
    assert(meta.description.length <= 160, `${page}: description too long (${meta.description.length})`);
    assert(meta.h1, `${page}: missing h1`);
}

// Hours shown in the page.
const { cafe, obrador } = business.locations;
assert.strictEqual(seo.formatShift(cafe.hours[1][0]), '8h-13h');
assert.strictEqual(seo.formatShift(obrador.hours[1][0]), '8:30h-13h');
assert.strictEqual(seo.formatShift(obrador.hours[6][0]), 'Tancat');

// JSON-LD: valid JSON, hours grouped by opens/closes, nothing that could close the <script>.
const [block] = seo.jsonLdFor('on-trobarnos');
assert(!block.includes('<'), 'JSON-LD must not contain "<"');
const graph = JSON.parse(block)['@graph'];
const byName = Object.fromEntries(graph.map((entity) => [entity.name, entity]));
const cafeHours = byName['La Fogaina Pa i Cafè'].openingHoursSpecification;
assert.strictEqual(cafeHours.length, 2); // 08:00-13:00 and 16:00-20:00
assert(cafeHours.every((spec) => spec.dayOfWeek.length === 5)); // Tuesday to Saturday
const obradorHours = byName['La Fogaina Pa i Obrador'].openingHoursSpecification;
assert.deepStrictEqual(obradorHours.map((spec) => spec.dayOfWeek.length).sort(), [4, 6]);
assert.strictEqual(byName['La Fogaina Pa i Obrador']['@type'], 'Bakery');
assert.strictEqual(byName['La Fogaina Pa i Cafè'].telephone, '+34646879062');
assert(JSON.parse(seo.jsonLdFor('cafeteria')[0])['@graph'][0].hasMenu.hasMenuSection.length > 0);
assert.deepStrictEqual(seo.jsonLdFor('pans'), []);

// Sitemap lists every page once, home as "/".
const sitemap = seo.sitemapXml();
assert.strictEqual((sitemap.match(/<loc>/g) || []).length, Object.keys(seo.pageMeta).length);
assert(sitemap.includes(`<loc>${business.url}/</loc>`));
assert(seo.robotsTxt().includes(`${business.url}/sitemap.xml`));

console.log('SEO checks passed');
