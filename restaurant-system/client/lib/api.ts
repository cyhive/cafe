/** Relative paths are proxied to the backend via next.config rewrites. */
const base = process.env.NEXT_PUBLIC_API_URL ?? '';

export function apiUrl(path: string): string {
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${base}${p}`;
}

export function assetUrl(path: string | undefined): string {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  const assetBase = process.env.NEXT_PUBLIC_ADMIN_URL ?? '';
  return `${assetBase}${path.startsWith('/') ? path : `/${path}`}`;
}
