import { FieldErrors } from "./validation";

export interface AuthFormState {
    /** Error not tied to a single field (bad credentials, account locked, …) */
    formError?: string;
    fieldErrors: FieldErrors;
    /** Submitted values echoed back so the form stays filled — never passwords */
    values: Record<string, string>;
}

export const initialAuthFormState: AuthFormState = {
    fieldErrors: {},
    values: {}
};
