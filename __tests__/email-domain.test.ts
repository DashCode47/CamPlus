import { describeDomains, isEmailInDomains, parseDomains } from '../src/core/utils/email-domain';

describe('parseDomains', () => {
  it('splits by comma or spaces, lowercases and drops "@"', () => {
    expect(parseDomains('espe.edu.ec, @UCE.edu.ec  epn.edu.ec')).toEqual(['espe.edu.ec', 'uce.edu.ec', 'epn.edu.ec']);
    expect(parseDomains('')).toEqual([]);
  });
});

describe('isEmailInDomains', () => {
  const espe = ['espe.edu.ec'];

  it('accepts the domain and its subdomains, any case, with spaces around', () => {
    expect(isEmailInDomains('ana@espe.edu.ec', espe)).toBe(true);
    expect(isEmailInDomains('  Ana.Perez@ESPE.EDU.EC ', espe)).toBe(true);
    expect(isEmailInDomains('ana@est.espe.edu.ec', espe)).toBe(true);
  });

  it('rejects other domains, look-alikes and broken emails', () => {
    expect(isEmailInDomains('ana@gmail.com', espe)).toBe(false);
    expect(isEmailInDomains('ana@fakeespe.edu.ec', espe)).toBe(false);
    expect(isEmailInDomains('ana@espe.edu.ec.evil.com', espe)).toBe(false);
    expect(isEmailInDomains('espe.edu.ec', espe)).toBe(false);
    expect(isEmailInDomains('@espe.edu.ec', espe)).toBe(false);
  });

  it('allows everything when the list is empty (bad Remote Config value)', () => {
    expect(isEmailInDomains('ana@gmail.com', [])).toBe(true);
  });
});

describe('the value in Firebase Remote Config', () => {
  const domains = parseDomains('@espe.edu.ec,@hotmail.com,@outlook.com,@gmail.com');

  it('parses to four domains and gates signup with them', () => {
    expect(domains).toEqual(['espe.edu.ec', 'hotmail.com', 'outlook.com', 'gmail.com']);
    expect(isEmailInDomains('ana@espe.edu.ec', domains)).toBe(true);
    expect(isEmailInDomains('ana@gmail.com', domains)).toBe(true);
    expect(isEmailInDomains('ana@yahoo.com', domains)).toBe(false);
  });
});

describe('describeDomains', () => {
  it('reads naturally in Spanish', () => {
    expect(describeDomains(['espe.edu.ec'])).toBe('@espe.edu.ec');
    expect(describeDomains(['espe.edu.ec', 'uce.edu.ec'])).toBe('@espe.edu.ec o @uce.edu.ec');
    expect(describeDomains(['a.ec', 'b.ec', 'c.ec'])).toBe('@a.ec, @b.ec o @c.ec');
  });
});
