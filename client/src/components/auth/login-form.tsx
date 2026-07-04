"use client";

import { useActionState } from "react";
import { Loader2, TriangleAlert } from "lucide-react";
import { loginAction } from "@/lib/actions/auth";
import { initialAuthFormState } from "@/lib/auth-form";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/password-input";
import { FieldError } from "@/components/field-error";

export function LoginForm() {
    const [state, formAction, isPending] = useActionState(
        loginAction,
        initialAuthFormState
    );

    return (
        <form action={formAction} noValidate className="grid gap-5">
            {state.formError && (
                <Alert variant="destructive">
                    <TriangleAlert aria-hidden />
                    <AlertTitle>{state.formError}</AlertTitle>
                </Alert>
            )}

            <div className="grid gap-2">
                <Label htmlFor="emailAddress">Email address</Label>
                <Input
                    id="emailAddress"
                    name="emailAddress"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    className="h-11"
                    defaultValue={state.values.emailAddress}
                    aria-invalid={!!state.fieldErrors.emailAddress}
                    aria-describedby="emailAddress-error"
                />
                <FieldError
                    id="emailAddress-error"
                    message={state.fieldErrors.emailAddress}
                />
            </div>

            <div className="grid gap-2">
                <Label htmlFor="password">Password</Label>
                <PasswordInput
                    id="password"
                    name="password"
                    autoComplete="current-password"
                    placeholder="••••••••"
                    className="h-11"
                    aria-invalid={!!state.fieldErrors.password}
                    aria-describedby="password-error"
                />
                <FieldError
                    id="password-error"
                    message={state.fieldErrors.password}
                />
            </div>

            <Button
                type="submit"
                size="lg"
                disabled={isPending}
                className="mt-1 h-11 w-full text-base"
            >
                {isPending && (
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                )}
                {isPending ? "Logging in…" : "Log in"}
            </Button>
        </form>
    );
}
