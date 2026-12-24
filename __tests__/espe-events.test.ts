import { EspePost, readDates, readDetails, readEvent, toText } from '../supabase/functions/_shared/espe-events';

const page = (details: Record<string, string>) =>
  `<h1>x</h1><dl class="ucarr-evento-single-dl">${Object.entries(details).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
   <aside><dl><dt>Fecha</dt><dd>enero 1, 2020</dd></dl></aside>`;

const post: EspePost = {
  id: 1,
  link: 'https://www.espe.edu.ec/eventos/novena/',
  title: { rendered: 'Novena &#8211; Navide&ntilde;a'.replace('&ntilde;', 'ñ') },
  content: { rendered: '<p>Uno &amp; dos</p>\n<p>Tres<br>cuatro</p><script>x()</script>' },
  _embedded: { 'wp:featuredmedia': [{ source_url: 'https://www.espe.edu.ec/a.jpg' }] },
};
const details = {
  'Categoría': 'Encuentro', Modalidad: 'Presencial', Lugar: 'Salón 2000',
  Fecha: 'diciembre 11, 2026 – diciembre 22, 2026', 'Sede(s)': 'Campus Latacunga, Campus Matriz Sangolquí',
};
const before = new Date('2026-12-01T12:00:00-05:00');

describe('events from the ESPE website', () => {
  it('reads one day or a range, and nothing else', () => {
    expect(readDates('diciembre 9, 2026')).toEqual(['2026-12-09', '2026-12-09']);
    expect(readDates(details.Fecha)).toEqual(['2026-12-11', '2026-12-22']);
    expect(readDates('december 9, 2026')).toBeNull();
    expect(readDates('diciembre 22, 2026 – diciembre 11, 2026')).toBeNull();
    expect(readDates(undefined)).toBeNull();
  });

  it('reads the details of the event, not those of related ones', () => {
    expect(readDetails(page(details)).Fecha).toBe(details.Fecha);
    expect(readDetails('<p>otro diseño</p>')).toEqual({});
  });

  it('turns HTML into paragraphs', () => {
    expect(toText(post.content.rendered)).toBe('Uno & dos\n\nTres\ncuatro');
  });

  it('builds the event without inventing an hour', () => {
    expect(readEvent(post, page(details), before)).toEqual({
      event: expect.objectContaining({
        nombre: 'Novena – Navideña',
        categoria: 'SOCIAL',
        fecha_inicio: '2026-12-11T00:00:00-05:00',
        fecha_fin: '2026-12-22T23:59:00-05:00',
        is_all_day: true,
        ubicacion: 'Salón 2000',
        source_url: post.link,
      }),
    });
  });

  it.each([
    ['convocatoria', { ...details, 'Categoría': 'Convocatoria' }, before],
    ['otra sede', { ...details, 'Sede(s)': 'Campus Latacunga' }, before],
    ['sin fecha', { ...details, Fecha: '' }, before],
    ['ya pasó', details, new Date('2026-12-23T00:00:00-05:00')],
  ])('leaves out: %s', (skip, d, now) => {
    expect(readEvent(post, page(d), now)).toEqual({ skip });
  });
});
