"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { apiFetch, applyAuthCookies, ApiErrorDetail } from "@/lib/api";
import {
    FieldErrors,
    validateLogin,
    validateSignup
} from "@/lib/validation";
import { AUTH_COOKIE_NAMES } from "@/lib/auth-cookies";
import { AuthFormState } from "@/lib/auth-form";

function toFieldErrors(errors: ApiErrorDetail[]): FieldErrors {
    const fieldErrors: FieldErrors = {};
    for (const error of errors) {
        if (error.field && !fieldErrors[error.field]) {
            fieldErrors[error.field] = error.message;
        }
    }
    return fieldErrors;
}

export async function signupAction(
    _prev: AuthFormState,
    formData: FormData
): Promise<AuthFormState> {
    const input = {
        fullName: String(formData.get("fullName") ?? ""),
        phoneNumber: String(formData.get("phoneNumber") ?? ""),
        emailAddress: String(formData.get("emailAddress") ?? ""),
        password: String(formData.get("password") ?? ""),
        confirmPassword: String(formData.get("confirmPassword") ?? "")
    };
    const safeValues = {
        fullName: input.fullName,
        phoneNumber: input.phoneNumber,
        emailAddress: input.emailAddress
    };

    const fieldErrors = validateSignup(input);
    if (Object.keys(fieldErrors).length > 0) {
        return { fieldErrors, values: safeValues };
    }

    const res = await apiFetch("/auth/signup", {
        method: "POST",
        body: input
    });

    if (!res.ok) {
        const apiFieldErrors = toFieldErrors(res.errors);
        return {
            formError:
                Object.keys(apiFieldErrors).length > 0 ? undefined : res.message,
            fieldErrors: apiFieldErrors,
            values: safeValues
        };
    }

    await applyAuthCookies(res.setCookies);
    redirect("/dashboard");
}

export async function loginAction(
    _prev: AuthFormState,
    formData: FormData
): Promise<AuthFormState> {
    const input = {
        emailAddress: String(formData.get("emailAddress") ?? ""),
        password: String(formData.get("password") ?? "")
    };
    const safeValues = { emailAddress: input.emailAddress };

    const fieldErrors = validateLogin(input);
    if (Object.keys(fieldErrors).length > 0) {
        return { fieldErrors, values: safeValues };
    }

    const res = await apiFetch("/auth/login", { method: "POST", body: input });

    if (!res.ok) {
        return {
            formError: res.message,
            fieldErrors: toFieldErrors(res.errors),
            values: safeValues
        };
    }

    await applyAuthCookies(res.setCookies);
    redirect("/dashboard");
}

export async function logoutAction() {
    // Revokes the refresh token server-side; returns cleared cookies
    const res = await apiFetch("/auth/logout", { method: "POST" });
    await applyAuthCookies(res.setCookies);

    // Belt and braces: drop local cookies even if the API was unreachable
    const cookieStore = await cookies();
    for (const name of AUTH_COOKIE_NAMES) cookieStore.delete(name);

    redirect("/login");
}
