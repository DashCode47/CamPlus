/**
 * A link typed by someone else, ready to open: only web addresses, with the site
 * it really goes to so the student can see it first. Null if it is anything else.
 */
export const webLink = (value?: string | null): { url: string; site: string } | null => {
  const text = value?.trim();
  if (!text || /\s/.test(text)) {return null;}
  const url = /^[a-z][a-z0-9+.-]*:/i.test(text) && !/^[a-z0-9.-]+\.[a-z]{2,}:\d/i.test(text) ? text : `https://${text}`;
  // No "user@" before the site: it is used to pass one site off as another.
  const match = url.match(/^https?:\/\/([a-z0-9-]+(?:\.[a-z0-9-]+)+)(?::\d+)?(?:[/?#][^\\]*)?$/i);
  return match ? { url, site: match[1].toLowerCase().replace(/^www\./, '') } : null;
};
