import { isForStudents, readAds, readCompanies, readOffer } from '../supabase/functions/_shared/multitrabajos';

const ad = (slug: string) => ({ id: '1', url: `https://www.multitrabajos.com/empleos/${slug}-1.html`, slug });
const companies = ['pichincha', 'banco-pichincha', 'eficacia', 'fundacion-crisfe', 'a.r.s.-del-ecuador'];

describe('offers from Multitrabajos', () => {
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
    ['vendedor-medio-tiempo-quito', true],
    ['gestora-social-part-time', true],
    ['instructor-de-ingles-a-tiempo-parcial-performia', true],
    ['cajera-medio-tiempo-guayaquil', false],
    ['vendedor-tiempo-completo-quito', false],
  ])('%s → %s', (slug, expected) => {
    expect(isForStudents(ad(slug))).toBe(expected);
  });

  it('separates the company when it is known, and does not guess otherwise', () => {
    expect(readOffer(ad('pasante-de-nomina-quito-eficacia'), companies))
      .toEqual({ title: 'Pasante de nómina Quito', type: 'INTERNSHIP', company: 'Eficacia', location: 'Quito' });
    expect(readOffer(ad('pasante-atraccion-talento-humano-banco-pichincha'), companies).company).toBe('Banco Pichincha');
    expect(readOffer(ad('pasante-field-services-directv'), companies))
      .toEqual({ title: 'Pasante field services directv', type: 'INTERNSHIP', company: '', location: null });
  });

  it('tells part-time jobs from internships, and drops phone numbers', () => {
    expect(readOffer(ad('impulsadora-quito-medio-tiempo-eficacia'), companies))
      .toEqual({ title: 'Impulsadora Quito medio tiempo', type: 'PART_TIME', company: 'Eficacia', location: 'Quito' });
    expect(readOffer(ad('pasante-contable-medio-tiempo'), companies).type).toBe('INTERNSHIP');
    expect(readOffer(ad('atencion-al-cliente-medio-tiempo-whatsapp-0991234567'), companies).title)
      .toBe('Atención al cliente medio tiempo whatsapp');
  });
});
