import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const LOCALE_ROOT = path.resolve(import.meta.dirname, '../packages/localization/locales');
const LANGS = ['en', 'or', 'hi'];
const NAMESPACES = ['common', 'home', 'services', 'contact'];

function collectKeys(obj, prefix = '') {
  return Object.entries(obj).flatMap(([key, value]) => {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return collectKeys(value, fullKey);
    }
    return [fullKey];
  });
}

describe('@safetrue/localization translations', () => {
  it('provides matching keys across en, or (Odia), and hi (Hindi) for every namespace', () => {
    for (const ns of NAMESPACES) {
      const enJson = JSON.parse(readFileSync(path.join(LOCALE_ROOT, 'en', `${ns}.json`), 'utf8'));
      const enKeys = collectKeys(enJson).sort();

      for (const lang of LANGS) {
        const json = JSON.parse(readFileSync(path.join(LOCALE_ROOT, lang, `${ns}.json`), 'utf8'));
        const keys = collectKeys(json).sort();
        expect(keys, `Mismatch in ${lang}/${ns}.json`).toEqual(enKeys);
      }
    }
  });

  it('contains Unicode Odia and Hindi characters in localized titles', () => {
    const orHome = JSON.parse(readFileSync(path.join(LOCALE_ROOT, 'or', 'home.json'), 'utf8'));
    const hiHome = JSON.parse(readFileSync(path.join(LOCALE_ROOT, 'hi', 'home.json'), 'utf8'));

    expect(/[\u0B00-\u0B7F]/.test(orHome.hero.headline)).toBe(true);
    expect(/[\u0900-\u097F]/.test(hiHome.hero.headline)).toBe(true);
  });
});
