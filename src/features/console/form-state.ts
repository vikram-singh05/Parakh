import type { ZodError } from "zod";

export type FormState = {
  error: string | null;
  message: string | null;
  fieldErrors: Record<string, string>;
};

export const initialFormState: FormState = {
  error: null,
  message: null,
  fieldErrors: {},
};

export function toFieldErrors(error: ZodError): Record<string, string> {
  const fields: Record<string, string> = {};

  for (const issue of error.issues) {
    const field = issue.path.join(".");
    if (field && !fields[field]) {
      fields[field] = issue.message;
    }
  }

  return fields;
}

export function invalidFormState(error: ZodError): FormState {
  return {
    error: "Check the marked fields and try again.",
    message: null,
    fieldErrors: toFieldErrors(error),
  };
}

export function actionError(message: string): FormState {
  return { error: message, message: null, fieldErrors: {} };
}

export function actionMessage(message: string): FormState {
  return { error: null, message, fieldErrors: {} };
}
