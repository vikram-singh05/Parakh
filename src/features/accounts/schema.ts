import { z } from "zod";

export const signInSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export const signUpSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter the name to show on your account.")
    .max(80, "Use 80 characters or fewer."),
  email: z.email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Use at least 8 characters.")
    .max(128, "Use 128 characters or fewer."),
});

export const deleteAccountSchema = z.object({
  confirmation: z
    .string()
    .trim()
    .refine((value) => value === "DELETE", "Type DELETE in capitals to confirm."),
});

export type AuthFieldName = "name" | "email" | "password" | "confirmation";

export type AuthFormState = {
  error: string | null;
  fieldErrors: Partial<Record<AuthFieldName, string>>;
};

export const initialAuthFormState: AuthFormState = {
  error: null,
  fieldErrors: {},
};
