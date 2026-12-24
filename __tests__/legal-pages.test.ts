import fs from 'fs';
import path from 'path';
import * as texts from '../src/features/legal/legal-texts';

const { legalPages } = require('../scripts/build-legal-pages');

describe('legal web pages', () => {
  it.each(Object.entries<string>(legalPages(texts)))('%s says the same as the app', (file, html) => {
    // If it fails: node scripts/build-legal-pages.js, then publish links/.
    expect(fs.readFileSync(path.join(__dirname, '../links/public', file), 'utf8')).toBe(html);
  });
});
