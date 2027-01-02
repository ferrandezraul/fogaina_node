// Self-check for the caption cleaning: node scripts/check-instagram.js (also `npm test`).
const assert = require('assert');
const { cleanCaption, formatDate } = require('../instagramFeed.js');

assert.strictEqual(cleanCaption('Pa nou!\n\n#pa #forn #olot'), 'Pa nou!');
assert.strictEqual(cleanCaption('Pa nou! #pa #forn'), 'Pa nou!');
assert.strictEqual(cleanCaption('Avui #pa de coca amb #tomàquet'), 'Avui #pa de coca amb #tomàquet'); // only trailing hashtags go
assert.strictEqual(cleanCaption('Pa nou!\n#pa'), 'Pa nou!'); // one hashtag on its own line
assert.strictEqual(cleanCaption('#només #hashtags'), '');
assert.strictEqual(cleanCaption(undefined), '');
assert.strictEqual(cleanCaption('Cafè ☕ #cafè #pa'), 'Cafè ☕');

// Dates: Catalan, in Spanish time (a post at 23:30 UTC on 31 Dec is already 1 January in Spain).
assert.strictEqual(formatDate('2025-03-12T10:00:00+0000'), '12 de març del 2025');
assert.strictEqual(formatDate('2024-12-31T23:30:00+0000'), '1 de gener del 2025');
assert.strictEqual(formatDate(undefined), '');
assert.strictEqual(formatDate('not a date'), '');

console.log('Instagram checks passed');
