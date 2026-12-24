/** "ahora", "hace 5 min", "hace 3 h", "hace 2 d", "12 dic". */
export const timeAgo = (iso: string, now: Date = new Date()): string => {
  const seconds = Math.max(0, (now.getTime() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) {return 'ahora';}
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) {return `hace ${minutes} min`;}
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {return `hace ${hours} h`;}
  const days = Math.floor(hours / 24);
  if (days < 7) {return `hace ${days} d`;}
  const d = new Date(iso);
  const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  return `${d.getDate()} ${months[d.getMonth()]}`;
};
