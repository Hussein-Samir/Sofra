import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import en from '../src/locales/en.js';
import ar from '../src/locales/ar.js';
import { ALLERGENS, DIET_TAGS, FOOD_TYPES, STORAGE, PACKAGING, BUSINESS_TYPES } from '@sofra/shared';
import { ORDER_STATUS, LISTING_STATUS, BUSINESS_STATUS, ROLES } from '@sofra/shared';

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const src = walk('src').filter((f) => /\.jsx?$/.test(f) && !f.includes('locales'));

test('Arabic and English have exactly the same keys', () => {
  assert.deepEqual(Object.keys(en).sort(), Object.keys(ar).sort());
});
test('no translation is empty', () => {
  for (const [k, v] of Object.entries({ ...en, ...ar })) assert.ok(String(v).trim(), k);
});
test('every key used in the code exists in both languages', () => {
  const used = new Set();
  for (const f of src) for (const m of fs.readFileSync(f, 'utf8').matchAll(/\bt\('([^']+)'/g)) if (!m[1].endsWith('.')) used.add(m[1]);
  const missing = [...used].filter((k) => !(k in en) || !(k in ar));
  assert.deepEqual(missing, []);
});
test('dynamic key families are complete', () => {
  const need = [
    ...ALLERGENS.map((a) => 'allergen.' + a), ...DIET_TAGS.map((a) => 'diet.' + a), ...FOOD_TYPES.map((a) => 'foodType.' + a), ...STORAGE.map((a) => 'storage.' + a),
    ...PACKAGING.map((a) => 'pack.' + a), ...BUSINESS_TYPES.map((a) => 'bizType.' + a), ...Object.values(ROLES).map((a) => 'role.' + a),
    ...Object.values(ORDER_STATUS).map((a) => 'status.' + a), ...Object.values(LISTING_STATUS).map((a) => 'status.' + a), ...Object.values(BUSINESS_STATUS).map((a) => 'status.' + a), ...Object.values(BUSINESS_STATUS).map((a) => 'bizstatus.' + a),
  ];
  assert.deepEqual(need.filter((k) => !(k in en) || !(k in ar)), []);
});
test('every error key the shared schemas can produce is translated', () => {
  const text = fs.readFileSync('../shared/src/schemas.js', 'utf8');
  const keys = [...new Set([...text.matchAll(/'(err\.[a-z_]+)'/g)].map((m) => m[1]))];
  assert.ok(keys.length > 20);
  assert.deepEqual(keys.filter((k) => !(k in en) || !(k in ar)), []);
});
test('every error code the API can return is translated', () => {
  const codes = new Set();
  for (const f of walk('../server/src').filter((x) => x.endsWith('.js'))) {
    const s = fs.readFileSync(f, 'utf8');
    for (const m of s.matchAll(/(?:badRequest|unauthorized|forbidden|notFound|conflict)\('([a-z_.]+)'\)/g)) codes.add(m[1]);
    for (const m of s.matchAll(/new AppError\(\d+, '([a-z_.]+)'/g)) codes.add(m[1]);
  }
  codes.add('forbidden'); codes.add('not_found');
  const missing = [...codes].filter((c) => !('api.' + c in en) || !('api.' + c in ar));
  assert.deepEqual(missing, []);
});
