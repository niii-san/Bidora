// Shared between the proxy (edge) and server actions — keep it dependency-free.

export interface ParsedSetCookie {
    name: string;
    value: string;
    maxAge?: number;
    expired: boolean;
}

export const AUTH_COOKIE_NAMES = ["accessToken", "refreshToken"] as const;

/**
 * Minimal Set-Cookie parser for mirroring the Express API's auth cookies
 * onto the Next.js response. Security attributes are not copied — we always
 * re-apply our own via authCookieOptions().
 */
export function parseSetCookie(header: string): ParsedSetCookie | null {
    const [pair, ...attrs] = header.split(";");
    const eq = pair.indexOf("=");
    if (eq === -1) return null;

    const name = pair.slice(0, eq).trim();
    let value = pair.slice(eq + 1).trim();
    try {
        value = decodeURIComponent(value);
    } catch {
        // keep raw value if it isn't URI-encoded
    }

    let maxAge: number | undefined;
    let expires: Date | undefined;
    for (const attr of attrs) {
        const [key, ...rest] = attr.split("=");
        const normalized = key.trim().toLowerCase();
        if (normalized === "max-age") maxAge = parseInt(rest.join("="), 10);
        else if (normalized === "expires") expires = new Date(rest.join("="));
    }

    const expired =
        !value ||
        (maxAge !== undefined && maxAge <= 0) ||
        (expires !== undefined && expires.getTime() <= Date.now());

    return { name, value, maxAge, expired };
}

export function authCookieOptions(maxAgeSeconds?: number) {
    return {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax" as const,
        path: "/",
        ...(maxAgeSeconds !== undefined && maxAgeSeconds > 0
            ? { maxAge: maxAgeSeconds }
            : {})
    };
}
