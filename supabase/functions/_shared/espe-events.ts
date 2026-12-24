/**
 * Reads an event from the ESPE website. Pure functions, tested in
 * __tests__/espe-events.test.ts: if the university redesigns its page, the
 * import stops finding dates and brings nothing, instead of bringing it wrong.
 */

export interface EspePost {
  id: number;
  link: string;
  title: { rendered: string };
  content: { rendered: string };
  _embedded?: { 'wp:featuredmedia'?: { source_url?: string }[] };
}

export interface ImportedEvent {
  nombre: string;
  descripcion: string;
  categoria: 'ACADEMIC' | 'SOCIAL' | 'OTHER';
  fecha_inicio: string;
  fecha_fin: string;
  is_all_day: true;
  ubicacion: string;
  imagen: string | null;
  source_name: string;
  source_url: string;
}

export const SOURCE = 'espe';
export const SOURCE_NAME = 'Web de la ESPE';

const MONTHS = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];
const NAMED: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—',
  laquo: '«', raquo: '»', ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’', hellip: '…',
};

const decode = (text: string) =>
  text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code: string) => {
    if (code[0] !== '#') {return NAMED[code.toLowerCase()] ?? whole;}
    const n = /^#x/i.test(code) ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
  });

/** HTML → plain text, one blank line between paragraphs. */
export const toText = (html: string) =>
  decode(
    html
      .replace(/<(script|style|aside|svg)\b[\s\S]*?<\/\1>/gi, '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|li|h[1-6]|div)>/gi, '\n\n')
      .replace(/<[^>]+>/g, ''),
  )
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

/** The "Detalles del evento" list: { Fecha: '…', Lugar: '…' }. */
export const readDetails = (page: string): Record<string, string> => {
  const list = page.match(/<dl class="ucarr-evento-single-dl">([\s\S]*?)<\/dl>/)?.[1] ?? '';
  const details: Record<string, string> = {};
  for (const [, key, value] of list.matchAll(/<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g)) {
    details[toText(key)] = toText(value);
  }
  return details;
};

/** "diciembre 11, 2026 – diciembre 22, 2026" → ['2026-12-11', '2026-12-22']. */
export const readDates = (text = ''): [string, string] | null => {
  const days: string[] = [];
  for (const [, name, day, year] of text.toLowerCase().matchAll(/([a-z]+) (\d{1,2}), (\d{4})/g)) {
    const month = MONTHS.indexOf(name) + 1;
    if (!month || +day < 1 || +day > 31) {return null;}
    days.push(`${year}-${String(month).padStart(2, '0')}-${day.padStart(2, '0')}`);
  }
  if (days.length < 1 || days.length > 2) {return null;}
  const [first, last = first] = days;
  return last >= first ? [first, last] : null;
};

const CATEGORY: Record<string, ImportedEvent['categoria']> = {
  Congreso: 'ACADEMIC', Seminario: 'ACADEMIC', Foro: 'ACADEMIC', Encuentro: 'SOCIAL', Feria: 'SOCIAL',
};

/** The event ready to insert, or why it is left out. */
export const readEvent = (post: EspePost, page: string, now: Date): { event: ImportedEvent } | { skip: string } => {
  const details = readDetails(page);
  // Tenders, admissions and enrollments: not something to attend.
  if (details['Categoría'] === 'Convocatoria') {return { skip: 'convocatoria' };}
  const online = details.Modalidad === 'Virtual';
  if (!online && !/sangolqu/i.test(details['Sede(s)'] ?? '')) {return { skip: 'otra sede' };}
  const dates = readDates(details.Fecha);
  if (!dates) {return { skip: 'sin fecha' };}
  // Ecuador is always UTC-5. The page gives days, not hours.
  const fecha_fin = `${dates[1]}T23:59:00-05:00`;
  if (new Date(fecha_fin) < now) {return { skip: 'ya pasó' };}

  const nombre = toText(post.title.rendered);
  const image = post._embedded?.['wp:featuredmedia']?.[0]?.source_url;
  return {
    event: {
      nombre,
      descripcion: toText(post.content.rendered) || nombre,
      categoria: CATEGORY[details['Categoría']] ?? 'OTHER',
      fecha_inicio: `${dates[0]}T00:00:00-05:00`,
      fecha_fin,
      is_all_day: true,
      ubicacion: details.Lugar || (online ? 'En línea' : 'Campus Sangolquí'),
      imagen: image?.startsWith('https://') ? image : null,
      source_name: SOURCE_NAME,
      source_url: post.link,
    },
  };
};
