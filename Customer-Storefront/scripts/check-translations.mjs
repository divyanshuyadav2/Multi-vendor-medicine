// Lists t('...') keys and validation messages used in src/ that are missing from the Spanish messages.
// Usage: node scripts/check-translations.mjs
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const es = JSON.parse(readFileSync('src/i18n/messages/es.json', 'utf8'));
const keys = new Set();
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    // Test files hold fixtures, not UI text.
    else if (/\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name)) {
      const source = readFileSync(path, 'utf8');
      // Long-form content that carries its own translations (e.g. the vendor agreement).
      if (source.includes('@i18n-self-translated')) continue;
      for (const match of source.matchAll(/\bt\(\s*(['"])((?:\\.|(?!\1).)*)\1\s*\)/g)) keys.add(match[2].replace(/\\'/g, "'"));
      for (const match of source.matchAll(/\b(?:label|title)\s*:\s*(['"])((?:\\.|(?!\1).)*)\1/g)) keys.add(match[2].replace(/\\'/g, "'"));
      // Message constants and *_MESSAGES maps (validation text kept outside the schema call).
      for (const match of source.matchAll(/\b[A-Z_]*MESSAGE\s*=\s*(['"])((?:\\.|(?!\1).)*)\1/g)) keys.add(match[2].replace(/\\'/g, "'"));
      for (const block of source.matchAll(/\b[A-Z_]*MESSAGES\b[^=]*=\s*\{([\s\S]*?)\n\}/g))
        for (const match of block[1].matchAll(/:\s*(['"])((?:\\.|(?!\1).)*)\1/g)) keys.add(match[2].replace(/\\'/g, "'"));
      // Validation messages: FieldError / VendorError show them through t().
      for (const match of source.matchAll(/\b(?:message|required)\s*[:(]\s*(['"])((?:\\.|(?!\1).)*)\1/g)) keys.add(match[2].replace(/\\'/g, "'"));
      for (const match of source.matchAll(/\.(?:min|max|length|regex|email|nonempty|url|refine)\((?:[^()'"]|\([^()]*\)|\/(?:\\.|[^/\n])+\/[a-z]*)*?,\s*(['"])((?:\\.|(?!\1).)*)\1/g)) keys.add(match[2].replace(/\\'/g, "'"));
    }
  }
};
walk('src');
// Environment variable names (config/env.ts required(...)) are not UI text.
const missing = [...keys].filter((key) => !(key in es) && !/^[A-Z0-9_]+$/.test(key)).sort();
console.log(missing.length ? missing.join('\n') : 'All keys translated.');
