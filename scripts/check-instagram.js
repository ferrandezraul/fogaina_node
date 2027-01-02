// Self-check for the caption cleaning: node scripts/check-instagram.js (also `npm test`).
const assert = require('assert');
const { cleanCaption } = require('../instagramFeed.js');

assert.strictEqual(cleanCaption('Pa nou!\n\n#pa #forn #olot'), 'Pa nou!');
assert.strictEqual(cleanCaption('Pa nou! #pa #forn'), 'Pa nou!');
assert.strictEqual(cleanCaption('Avui #pa de coca amb #tomàquet'), 'Avui #pa de coca amb #tomàquet'); // only trailing hashtags go
assert.strictEqual(cleanCaption('Pa nou!\n#pa'), 'Pa nou!'); // one hashtag on its own line
assert.strictEqual(cleanCaption('#només #hashtags'), '');
assert.strictEqual(cleanCaption(undefined), '');
assert.strictEqual(cleanCaption('Cafè ☕ #cafè #pa'), 'Cafè ☕');

console.log('Instagram checks passed');
