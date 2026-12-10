/**
 * Institutional email rule (pure, testable). The flag and the domain list
 * come from Firebase Remote Config (see services/remote-config.ts).
 */

/** "espe.edu.ec, uce.edu.ec" → ['espe.edu.ec', 'uce.edu.ec'] (lowercase, no "@"). */
export const parseDomains = (raw: string): string[] =>
  raw
    .split(/[,\s]+/)
    .map(d => d.trim().toLowerCase().replace(/^@/, ''))
    .filter(Boolean);

/**
 * True when the email belongs to one of the domains, or to a subdomain of one
 * (alumno@est.espe.edu.ec counts for espe.edu.ec). An empty domain list
 * allows everything, so a bad Remote Config value never locks out signups.
 */
export const isEmailInDomains = (email: string, domains: string[]): boolean => {
  if (domains.length === 0) {return true;}
  const at = email.trim().toLowerCase().lastIndexOf('@');
  if (at < 1) {return false;}
  const host = email.trim().toLowerCase().slice(at + 1);
  return domains.some(d => host === d || host.endsWith(`.${d}`));
};

/** "espe.edu.ec" → "@espe.edu.ec"; two or more → "@espe.edu.ec o @uce.edu.ec". */
export const describeDomains = (domains: string[]): string => {
  const list = domains.map(d => `@${d}`);
  if (list.length <= 1) {return list[0] ?? '';}
  return `${list.slice(0, -1).join(', ')} o ${list[list.length - 1]}`;
};
