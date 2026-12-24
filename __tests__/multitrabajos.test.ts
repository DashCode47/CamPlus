import { isNearbyInternship, readAds, readCompanies, readInternship } from '../supabase/functions/_shared/multitrabajos';

const ad = (slug: string) => ({ id: '1', url: `https://www.multitrabajos.com/empleos/${slug}-1.html`, slug });
const companies = ['pichincha', 'banco-pichincha', 'eficacia', 'fundacion-crisfe', 'a.r.s.-del-ecuador'];

describe('internships from Multitrabajos', () => {
  it('reads ads and companies from the lists, and ignores other links', () => {
    const list = '<url><loc>https://www.multitrabajos.com/empleos/pasante-legal-la-fabril-s.a.-1118707321.html</loc></url>'
      + '<url><loc>https://otro.com/empleos/pasante-1.html</loc></url>';
    expect(readAds(list)).toEqual([{
      id: '1118707321', slug: 'pasante-legal-la-fabril-s.a.',
      url: 'https://www.multitrabajos.com/empleos/pasante-legal-la-fabril-s.a.-1118707321.html',
    }]);
    expect(readCompanies('<loc>https://www.multitrabajos.com/perfiles/empresa_arca-ecuador._1822280.html')).toEqual(['arca-ecuador.']);
  });

  it.each([
    ['pasante-de-nomina-quito-eficacia', true],
    ['pasantia-en-sistemas-fesaecuador-s.a.', true],
    ['practicante-desarrollo-comercial.', true],
    ['programa-de-pasantias-|-quito-guayaquil-cuenca-y-manta', true],
    ['pasante-de-recursos-humanos_-uio-sgf-global', true],
    ['pasantes-de-derecho-guayaquil-claro', false],
    ['pasante-talento-humano-santo-domingo-pronaca', false],
    ['jefe-de-producto-y-compras', false],
    ['vendedor-medio-tiempo-quito', false],
  ])('%s → %s', (slug, expected) => {
    expect(isNearbyInternship(ad(slug))).toBe(expected);
  });

  it('separates the company when it is known, and does not guess otherwise', () => {
    expect(readInternship(ad('pasante-de-nomina-quito-eficacia'), companies))
      .toEqual({ title: 'Pasante de nómina Quito', company: 'Eficacia', location: 'Quito' });
    expect(readInternship(ad('pasante-atraccion-talento-humano-banco-pichincha'), companies).company).toBe('Banco Pichincha');
    expect(readInternship(ad('pasante-field-services-directv'), companies))
      .toEqual({ title: 'Pasante field services directv', company: '', location: null });
  });
});
