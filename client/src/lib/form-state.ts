// Shared shape for useActionState-driven forms (plain module — importable
// from both client components and "use server" files)

export interface FormState {
  formError?: string;
  success?: string;
  fieldErrors: Record<string, string>;
  values: Record<string, string>;
}

export const initialFormState: FormState = {
  fieldErrors: {},
  values: {},
};
