// Merges { "English": "Español" } pairs into es.json (and the English identity into en.json).
// Usage: node scripts/add-translations.mjs path/to/pairs.json
import { readFileSync, writeFileSync } from 'node:fs';

const pairs = JSON.parse(readFileSync(process.argv[2], 'utf8'));
for (const [file, pick] of [['src/i18n/messages/es.json', (en, es) => es], ['src/i18n/messages/en.json', (en) => en]]) {
  const messages = JSON.parse(readFileSync(file, 'utf8'));
  for (const [en, es] of Object.entries(pairs)) if (!(en in messages)) messages[en] = pick(en, es);
  writeFileSync(file, `${JSON.stringify(messages, null, 2)}\n`);
}
console.log(`Merged ${Object.keys(pairs).length} keys.`);
