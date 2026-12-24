/**
 * Finds internships and part-time jobs in the list of ads Multitrabajos publishes for search
 * engines (the sitemap in its robots.txt). The ads themselves are never opened:
 * all there is to read is the address, "pasante-de-nomina-quito-eficacia-111.html".
 * Pure functions, tested in __tests__/multitrabajos.test.ts.
 */

export const SOURCE = 'multitrabajos';
export const SOURCE_NAME = 'Multitrabajos';
export const ADS = 'https://www.multitrabajos.com/sitemap_avisos_bum.xml';
export const COMPANIES = 'https://www.multitrabajos.com/sitemap_empresas_bum.xml';

export interface Ad {
  id: string;
  url: string;
  slug: string;
}

export type OfferType = 'INTERNSHIP' | 'PART_TIME';

export interface Offer {
  title: string;
  type: OfferType;
  /** Empty when the address does not say which part is the company. */
  company: string;
  location: string | null;
}

const INTERNSHIP = /(^|-)(pasant(e|es|ia|ias)|practicantes?)(-|_|$)/;
const PART_TIME = /(^|[-_|])(medio[-_]tiempo|part[-_]time|tiempo[-_]parcial)([-_|.]|$)/;
const NEARBY = /(^|[-_|])(quito|uio|sangolqui|ruminahui|valles?|cumbaya|tumbaco|pifo)([-_|]|$)/;
const FAR = /(^|[-_|])(guayaquil|gye|cuenca|machala|manta|portoviejo|santo-domingo|ambato|latacunga|lasso|cotopaxi|riobamba|loja|ibarra|esmeraldas|posorja|duran|quevedo|babahoyo|milagro|tena|puyo|coca|cayambe|galapagos)([-_|]|$)/;

export const readAds = (sitemap: string): Ad[] =>
  [...sitemap.matchAll(/<loc>\s*(https:\/\/www\.multitrabajos\.com\/empleos\/([^<\s/]+)-(\d+)\.html)\s*<\/loc>/g)]
    .map(([, url, slug, id]) => ({ id, url, slug: slug.toLowerCase() }));

/** Company names as they appear at the end of an ad's address. */
export const readCompanies = (sitemap: string): string[] =>
  [...sitemap.matchAll(/\/perfiles\/empresa_([^<\s/]+)_\d+\.html/g)].map(([, slug]) => slug.toLowerCase());

/** A part-time internship is an internship. Null: not an offer for students. */
const offerType = (slug: string): OfferType | null =>
  INTERNSHIP.test(slug) ? 'INTERNSHIP' : PART_TIME.test(slug) ? 'PART_TIME' : null;

/** Names Quito or the valley. */
export const isNearby = ({ slug }: Ad): boolean => NEARBY.test(slug);

/** Something a student from Sangolquí could take: not an offer that names only another city. */
export const isForStudents = (ad: Ad): boolean =>
  offerType(ad.slug) !== null && (isNearby(ad) || !FAR.test(ad.slug));

// Addresses have no accents. These are the words internships use most.
const SPELLING: Record<string, string> = {
  nomina: 'nómina', auditoria: 'auditoría', diseno: 'diseño', grafico: 'gráfico', tecnologia: 'tecnología',
  informacion: 'información', ingenieria: 'ingeniería', mecanica: 'mecánica', logistica: 'logística',
  produccion: 'producción', seleccion: 'selección', gestion: 'gestión', atencion: 'atención', atraccion: 'atracción',
  tesoreria: 'tesorería', comunicacion: 'comunicación', credito: 'crédito', tecnico: 'técnico', pasantia: 'pasantía',
  pasantias: 'pasantías', area: 'área', gastronomia: 'gastronomía', capacitacion: 'capacitación', biologia: 'biología',
  electronica: 'electrónica', electrica: 'eléctrica', construccion: 'construcción', quito: 'Quito', uio: 'Quito',
  ingles: 'inglés', sangolqui: 'Sangolquí', batan: 'Batán', cumbaya: 'Cumbayá', ti: 'TI', it: 'IT',
};
const SMALL = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y', 'e', 'en', 'para', 'con', 'a']);

// Some ads carry a phone number in their name: it is not part of the job.
const words = (slug: string) => slug.split(/[-_|]+/).filter(word => word && !/^\d{7,}$/.test(word));
const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

export const readOffer = (ad: Ad, companies: string[]): Offer => {
  const type = offerType(ad.slug) ?? 'PART_TIME';
  // The longest match wins: "banco-pichincha" before "pichincha".
  const company = companies
    .filter(name => name && ad.slug.endsWith(`-${name}`) && offerType(ad.slug.slice(0, -name.length - 1)) === type)
    .sort((a, b) => b.length - a.length)[0] ?? '';
  const title = words(company ? ad.slug.slice(0, -company.length - 1) : ad.slug)
    .map(word => SPELLING[word] ?? word)
    .join(' ');
  return {
    title: capital(title),
    type,
    company: words(company).map((w, i) => (i > 0 && SMALL.has(w) ? w : /\.\w/.test(w) ? w.toUpperCase() : capital(w))).join(' '),
    location: /(^|[-_|])sangolqui([-_|]|$)/.test(ad.slug) ? 'Sangolquí' : /(^|[-_|])(quito|uio)([-_|]|$)/.test(ad.slug) ? 'Quito' : null,
  };
};
