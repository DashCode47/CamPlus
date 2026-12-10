import { buildLink, parseLink, DEFAULT_LINKS_DOMAIN } from '../src/core/utils/deep-link';

const ID = '3f2c8a1e-9b4d-4c6e-8f00-1234567890ab';
const D = DEFAULT_LINKS_DOMAIN;

describe('buildLink', () => {
  it('uses the Spanish paths', () => {
    expect(buildLink({ kind: 'plan', id: ID })).toBe(`https://${D}/plan/${ID}`);
    expect(buildLink({ kind: 'event', id: ID })).toBe(`https://${D}/evento/${ID}`);
    expect(buildLink({ kind: 'product', id: ID })).toBe(`https://${D}/producto/${ID}`);
  });
});

describe('parseLink', () => {
  it('reads every link it builds', () => {
    (['plan', 'event', 'product'] as const).forEach(kind => {
      expect(parseLink(buildLink({ kind, id: ID }))).toEqual({ kind, id: ID });
    });
  });

  it('reads the app scheme', () => {
    expect(parseLink(`camplus://evento/${ID}`)).toEqual({ kind: 'event', id: ID });
    expect(parseLink(`CAMPLUS://plan/${ID}`)).toEqual({ kind: 'plan', id: ID });
  });

  it('ignores query strings, hashes, trailing slashes and www', () => {
    expect(parseLink(`https://${D}/producto/${ID}/?utm_source=whatsapp#x`)).toEqual({ kind: 'product', id: ID });
    expect(parseLink(`https://www.${D}/plan/${ID}`)).toEqual({ kind: 'plan', id: ID });
  });

  it('normalizes the id to lowercase', () => {
    expect(parseLink(`https://${D}/plan/${ID.toUpperCase()}`)).toEqual({ kind: 'plan', id: ID });
  });

  it('rejects other domains, unknown paths and bad ids', () => {
    expect(parseLink(`https://evil.example/plan/${ID}`)).toBeNull();
    expect(parseLink(`https://${D}/usuario/${ID}`)).toBeNull();
    expect(parseLink(`https://${D}/plan/123`)).toBeNull();
    expect(parseLink(`https://${D}/plan`)).toBeNull();
    expect(parseLink('camplus://')).toBeNull();
    expect(parseLink('')).toBeNull();
    expect(parseLink(null)).toBeNull();
  });

  it('accepts a custom domain list', () => {
    expect(parseLink(`https://camplus.app/plan/${ID}`, ['camplus.app'])).toEqual({ kind: 'plan', id: ID });
    expect(parseLink(`https://${D}/plan/${ID}`, ['camplus.app'])).toBeNull();
  });
});
