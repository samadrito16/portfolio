/** Prefix a root-relative path with Astro's configured base URL. */
export function withBase(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/?$/, '/')
  return base + path.replace(/^\//, '')
}
