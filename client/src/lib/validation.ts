// Client-side mirror of the API's validation rules
// (server/src/constants/app-requirements.constant.ts). The API remains the
// source of truth — these just give instant feedback before a round trip.

export const authRules = {
    fullName: { min: 1, max: 32 },
    password: { min: 8, max: 24 },
    emailPattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    emailMax: 254,
    phonePattern: /^\+?[\d\s\-()]{7,20}$/
};

export type FieldErrors = Record<string, string>;

export interface SignupInput {
    fullName: string;
    phoneNumber: string;
    emailAddress: string;
    password: string;
    confirmPassword: string;
}

export interface LoginInput {
    emailAddress: string;
    password: string;
}

export function validateSignup(input: SignupInput): FieldErrors {
    const errors: FieldErrors = {};

    const fullName = input.fullName.trim();
    if (!fullName) errors.fullName = "Full name is required";
    else if (fullName.length > authRules.fullName.max)
        errors.fullName = `Full name must be ${authRules.fullName.max} characters or less`;

    const emailAddress = input.emailAddress.trim();
    if (!emailAddress) errors.emailAddress = "Email address is required";
    else if (
        emailAddress.length > authRules.emailMax ||
        !authRules.emailPattern.test(emailAddress)
    )
        errors.emailAddress = "Enter a valid email address";

    const phoneNumber = input.phoneNumber.trim();
    if (!phoneNumber) errors.phoneNumber = "Phone number is required";
    else if (!authRules.phonePattern.test(phoneNumber))
        errors.phoneNumber = "Enter a valid phone number";

    if (!input.password) errors.password = "Password is required";
    else if (input.password.length < authRules.password.min)
        errors.password = `Password must be at least ${authRules.password.min} characters`;
    else if (input.password.length > authRules.password.max)
        errors.password = `Password must be ${authRules.password.max} characters or less`;

    if (!input.confirmPassword)
        errors.confirmPassword = "Confirm your password";
    else if (input.confirmPassword !== input.password)
        errors.confirmPassword = "Passwords don't match";

    return errors;
}

export function validateLogin(input: LoginInput): FieldErrors {
    const errors: FieldErrors = {};
    if (!input.emailAddress.trim())
        errors.emailAddress = "Email address is required";
    if (!input.password) errors.password = "Password is required";
    return errors;
}
