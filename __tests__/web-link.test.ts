import { webLink } from '../src/core/utils/web-link';

describe('webLink', () => {
  it('opens web addresses and names their site', () => {
    expect(webLink(' https://www.Meet2go.com/evento/12?x=1 ')).toEqual({ url: 'https://www.Meet2go.com/evento/12?x=1', site: 'meet2go.com' });
    expect(webLink('http://entradas.ec')).toEqual({ url: 'http://entradas.ec', site: 'entradas.ec' });
  });

  it('adds https when it is missing', () => {
    expect(webLink('entradas.ec/fiesta')).toEqual({ url: 'https://entradas.ec/fiesta', site: 'entradas.ec' });
    expect(webLink('entradas.ec:8080/a')?.url).toBe('https://entradas.ec:8080/a');
  });

  it('rejects anything that is not a plain web address', () => {
    ['', '   ', null, undefined, 'pronto', 'javascript:alert(1)', 'tel:0990000000', 'camplus://plan/1',
      'https://banco.com@malo.com', 'https://malo.com\\@banco.com', 'https://a b.com'].forEach(value =>
      expect(webLink(value)).toBeNull());
  });
});
