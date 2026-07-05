import { NextRequest, NextResponse } from "next/server";
import {
    AUTH_COOKIE_NAMES,
    ParsedSetCookie,
    authCookieOptions,
    parseSetCookie
} from "@/lib/auth-cookies";

const API_URL = process.env.SERVER_API_URL ?? "http://localhost:8080/api/v1";

const PROTECTED_PREFIXES = [
    "/dashboard",
    "/settings",
    "/sell",
    "/my-listings",
    "/wallet",
    "/watchlist",
    "/admin"
];
const AUTH_PAGES = ["/login", "/signup"];

export async function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;
    const hasAccessToken = request.cookies.has("accessToken");
    const refreshToken = request.cookies.get("refreshToken")?.value;

    const isProtected = PROTECTED_PREFIXES.some((prefix) =>
        pathname.startsWith(prefix)
    );
    const isAuthPage = AUTH_PAGES.includes(pathname);
    // Server-action POSTs must never receive a redirect — the action
    // transport can't follow one and renders an error page. Let the
    // action run; its own API call fails with 401 and surfaces inline.
    const isServerAction =
        request.method === "POST" && request.headers.has("next-action");

    // Access token expired but the session may still be alive: refresh
    // silently so the user never sees a login screen mid-session.
    if (!hasAccessToken && refreshToken) {
        const setCookies = await tryRefresh(refreshToken);

        if (setCookies) {
            const parsed = setCookies
                .map(parseSetCookie)
                .filter((c): c is ParsedSetCookie => c !== null);

            const response =
                isAuthPage && !isServerAction
                    ? NextResponse.redirect(new URL("/dashboard", request.url))
                    : NextResponse.next({
                          request: {
                              headers: withFreshCookies(request, parsed)
                          }
                      });

            for (const cookie of parsed) {
                if (cookie.expired) response.cookies.delete(cookie.name);
                else
                    response.cookies.set(
                        cookie.name,
                        cookie.value,
                        authCookieOptions(cookie.maxAge)
                    );
            }
            return response;
        }

        // Session is dead — clean up and (if needed) send to login
        const response =
            isProtected && !isServerAction
                ? NextResponse.redirect(new URL("/login", request.url))
                : NextResponse.next();
        for (const name of AUTH_COOKIE_NAMES) response.cookies.delete(name);
        return response;
    }

    if (isProtected && !hasAccessToken && !isServerAction) {
        return NextResponse.redirect(new URL("/login", request.url));
    }
    if (isAuthPage && hasAccessToken && !isServerAction) {
        return NextResponse.redirect(new URL("/dashboard", request.url));
    }
    return NextResponse.next();
}

async function tryRefresh(refreshToken: string): Promise<string[] | null> {
    try {
        const res = await fetch(`${API_URL}/auth/refresh`, {
            method: "POST",
            headers: { cookie: `refreshToken=${refreshToken}` },
            cache: "no-store"
        });
        if (!res.ok) return null;
        return res.headers.getSetCookie();
    } catch {
        return null;
    }
}

/**
 * Rewrites the forwarded request's cookie header so server components in
 * this same render already see the rotated tokens (response cookies only
 * reach the browser afterwards).
 */
function withFreshCookies(
    request: NextRequest,
    parsed: ParsedSetCookie[]
): Headers {
    const jar = new Map(
        request.cookies.getAll().map((c) => [c.name, c.value])
    );
    for (const cookie of parsed) {
        if (cookie.expired) jar.delete(cookie.name);
        else jar.set(cookie.name, cookie.value);
    }
    const headers = new Headers(request.headers);
    headers.set(
        "cookie",
        [...jar].map(([name, value]) => `${name}=${value}`).join("; ")
    );
    return headers;
}

export const config = {
    matcher: [
        "/dashboard/:path*",
        "/settings/:path*",
        "/sell/:path*",
        "/my-listings/:path*",
        "/wallet/:path*",
        "/watchlist/:path*",
        "/admin/:path*",
        "/login",
        "/signup",
        // silent-refresh coverage for public pages that render user state
        "/",
        "/listings/:path*",
        "/users/:path*"
    ]
};
