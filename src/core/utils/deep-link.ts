/**
 * Shared links (pure, testable).
 *
 *   https://<LINKS_DOMAIN>/plan/<uuid>      → plan detail (Planes)
 *   https://<LINKS_DOMAIN>/evento/<uuid>    → event detail
 *   https://<LINKS_DOMAIN>/producto/<uuid>  → marketplace product
 *
 * The same paths work with the app scheme (camplus://plan/<uuid>). The https
 * form is the one we share: WhatsApp and Instagram make it tappable, it opens
 * the app when installed (Universal Links / App Links) and a web page with
 * store buttons when not (links/ in this repo).
 */

export type LinkKind = 'plan' | 'event' | 'product';

export interface LinkTarget {
  kind: LinkKind;
  id: string;
}

export const APP_SCHEME = 'camplus';
export const DEFAULT_LINKS_DOMAIN = 'camplus-links.vercel.app';

const PATH_BY_KIND: Record<LinkKind, string> = {
  plan: 'plan',
  event: 'evento',
  product: 'producto',
};

const KIND_BY_PATH: Record<string, LinkKind> = {
  plan: 'plan',
  planes: 'plan',
  evento: 'event',
  eventos: 'event',
  event: 'event',
  producto: 'product',
  productos: 'product',
  product: 'product',
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const buildLink = (target: LinkTarget, domain: string = DEFAULT_LINKS_DOMAIN): string =>
  `https://${domain}/${PATH_BY_KIND[target.kind]}/${target.id}`;

/**
 * Reads a shared link. Accepts the https form (only from `domains`), the app
 * scheme, a trailing slash and query strings (utm, etc.). Anything else, or
 * an id that is not a UUID, gives null.
 */
export const parseLink = (url: string | null | undefined, domains: string[] = [DEFAULT_LINKS_DOMAIN]): LinkTarget | null => {
  if (!url) {return null;}
  const trimmed = url.trim();
  let path: string;

  const scheme = `${APP_SCHEME}://`;
  if (trimmed.toLowerCase().startsWith(scheme)) {
    path = trimmed.slice(scheme.length);
  } else {
    const match = trimmed.match(/^https?:\/\/([^/?#]+)(\/[^?#]*)?/i);
    if (!match) {return null;}
    const host = match[1].toLowerCase().replace(/^www\./, '');
    if (!domains.map(d => d.toLowerCase()).includes(host)) {return null;}
    path = match[2] ?? '';
  }

  const parts = path.split(/[?#]/)[0].split('/').filter(Boolean);
  if (parts.length < 2) {return null;}
  const kind = KIND_BY_PATH[parts[0].toLowerCase()];
  const id = decodeURIComponent(parts[1]);
  if (!kind || !UUID.test(id)) {return null;}
  return { kind, id: id.toLowerCase() };
};
