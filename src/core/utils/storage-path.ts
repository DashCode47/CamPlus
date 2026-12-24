/** Path of a file inside a public storage bucket, from its public URL. */
export const storagePath = (url: string, bucket: string): string | null => {
  const marker = `/object/public/${bucket}/`;
  const at = url.indexOf(marker);
  return at < 0 ? null : decodeURIComponent(url.slice(at + marker.length).split('?')[0]);
};
