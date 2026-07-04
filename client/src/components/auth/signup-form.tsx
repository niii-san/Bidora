"use client";

import { useActionState } from "react";
import { Loader2, TriangleAlert } from "lucide-react";
import { signupAction } from "@/lib/actions/auth";
import { initialAuthFormState } from "@/lib/auth-form";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/password-input";
import { FieldError } from "@/components/field-error";

export function SignupForm() {
    const [state, formAction, isPending] = useActionState(
        signupAction,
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

            <div className="grid gap-5 sm:grid-cols-2">
                <div className="grid content-start gap-2">
                    <Label htmlFor="fullName">Full name</Label>
                    <Input
                        id="fullName"
                        name="fullName"
                        autoComplete="name"
                        placeholder="Ada Lovelace"
                        className="h-11"
                        defaultValue={state.values.fullName}
                        aria-invalid={!!state.fieldErrors.fullName}
                        aria-describedby="fullName-error"
                    />
                    <FieldError
                        id="fullName-error"
                        message={state.fieldErrors.fullName}
                    />
                </div>

                <div className="grid content-start gap-2">
                    <Label htmlFor="phoneNumber">Phone number</Label>
                    <Input
                        id="phoneNumber"
                        name="phoneNumber"
                        type="tel"
                        autoComplete="tel"
                        placeholder="+977 98XXXXXXXX"
                        className="h-11"
                        defaultValue={state.values.phoneNumber}
                        aria-invalid={!!state.fieldErrors.phoneNumber}
                        aria-describedby="phoneNumber-error"
                    />
                    <FieldError
                        id="phoneNumber-error"
                        message={state.fieldErrors.phoneNumber}
                    />
                </div>
            </div>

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

            <div className="grid gap-5 sm:grid-cols-2">
                <div className="grid content-start gap-2">
                    <Label htmlFor="password">Password</Label>
                    <PasswordInput
                        id="password"
                        name="password"
                        autoComplete="new-password"
                        placeholder="8–24 characters"
                        className="h-11"
                        aria-invalid={!!state.fieldErrors.password}
                        aria-describedby="password-error"
                    />
                    <FieldError
                        id="password-error"
                        message={state.fieldErrors.password}
                    />
                </div>

                <div className="grid content-start gap-2">
                    <Label htmlFor="confirmPassword">Confirm password</Label>
                    <PasswordInput
                        id="confirmPassword"
                        name="confirmPassword"
                        autoComplete="new-password"
                        placeholder="Repeat password"
                        className="h-11"
                        aria-invalid={!!state.fieldErrors.confirmPassword}
                        aria-describedby="confirmPassword-error"
                    />
                    <FieldError
                        id="confirmPassword-error"
                        message={state.fieldErrors.confirmPassword}
                    />
                </div>
            </div>

            <p className="text-xs leading-5 text-muted-foreground">
                By creating an account you agree to bid in good faith — every
                bid on Bidora is a commitment to buy.
            </p>

            <Button
                type="submit"
                size="lg"
                disabled={isPending}
                className="h-11 w-full text-base"
            >
                {isPending && (
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                )}
                {isPending ? "Creating account…" : "Create account"}
            </Button>
        </form>
    );
}
