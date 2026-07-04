import "server-only";
import { cookies } from "next/headers";
import { parseSetCookie, authCookieOptions } from "./auth-cookies";

const API_URL = process.env.SERVER_API_URL ?? "http://localhost:8080/api/v1";

export interface ApiErrorDetail {
    field?: string;
    code: string;
    message: string;
}

export interface ApiPagination {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
}

export interface ApiResponse<T> {
    ok: boolean;
    status: number;
    message: string;
    data: T | null;
    pagination?: ApiPagination;
    errorCode?: string;
    errors: ApiErrorDetail[];
    /** Raw Set-Cookie headers from the API, to mirror via applyAuthCookies */
    setCookies: string[];
}

/**
 * Server-side fetch against the Express API. Forwards the incoming request's
 * cookies so the API sees the caller's session; never runs in the browser.
 */
export async function apiFetch<T = unknown>(
    path: string,
    init?: { method?: string; body?: unknown }
): Promise<ApiResponse<T>> {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
        .getAll()
        .map((c) => `${c.name}=${c.value}`)
        .join("; ");

    // FormData bodies (file uploads) go through as multipart — fetch sets
    // the boundary header itself
    const isFormData = init?.body instanceof FormData;

    let res: Response;
    try {
        res = await fetch(`${API_URL}${path}`, {
            method: init?.method ?? "GET",
            headers: {
                ...(isFormData ? {} : { "Content-Type": "application/json" }),
                ...(cookieHeader ? { cookie: cookieHeader } : {})
            },
            body:
                init?.body === undefined
                    ? undefined
                    : isFormData
                      ? (init.body as FormData)
                      : JSON.stringify(init.body),
            cache: "no-store"
        });
    } catch {
        return {
            ok: false,
            status: 0,
            message: "Cannot reach the Bidora server. Please try again shortly.",
            data: null,
            errors: [],
            setCookies: []
        };
    }

    let json: {
        success?: boolean;
        message?: string;
        data?: T;
        pagination?: ApiPagination;
        errorCode?: string;
        errors?: ApiErrorDetail[];
    } | null = null;
    try {
        json = await res.json();
    } catch {
        // non-JSON response body
    }

    return {
        ok: res.ok && json?.success === true,
        status: res.status,
        message: json?.message ?? "Unexpected server response",
        data: json?.data ?? null,
        pagination: json?.pagination,
        errorCode: json?.errorCode,
        errors: json?.errors ?? [],
        setCookies: res.headers.getSetCookie()
    };
}

/**
 * Mirrors the API's auth cookies onto the Next.js response.
 * Only callable where cookies are mutable (Server Actions, Route Handlers).
 */
export async function applyAuthCookies(setCookies: string[]) {
    const cookieStore = await cookies();
    for (const header of setCookies) {
        const parsed = parseSetCookie(header);
        if (!parsed) continue;
        if (parsed.expired) {
            cookieStore.delete(parsed.name);
        } else {
            cookieStore.set(
                parsed.name,
                parsed.value,
                authCookieOptions(parsed.maxAge)
            );
        }
    }
}
