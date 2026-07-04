const STATIC_URL =
  process.env.NEXT_PUBLIC_STATIC_URL ?? "http://localhost:8080";

/**
 * Absolute URL for an image path returned by the API
 * (e.g. "/static/images/avatars/x.webp"). Safe in client components.
 */
export function mediaUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  return `${STATIC_URL}${path}`;
}
