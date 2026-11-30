import "server-only";
import { z } from "zod";

const postgresUrl = z
  .url()
  .refine(
    (value) => value.startsWith("postgres://") || value.startsWith("postgresql://"),
    "must be a postgres:// or postgresql:// URL",
  );

export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: postgresUrl,
  DATABASE_URL_UNPOOLED: postgresUrl,
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.url(),
  // Optional. The account that signs up with this address is promoted to admin.
  ADMIN_EMAIL: z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z.email().optional(),
  ),
  GEMINI_API_KEY: z.string().min(1),
  VISION_MODEL: z.string().min(1),
  // Gemini is the real provider. `fixture` exists only for local/CI workflow
  // tests; it must not populate a production report.
  VISION_PROVIDER: z.enum(["gemini", "fixture"]).default("gemini"),
  EMBEDDING_MODEL: z.string().min(1),
  EMBEDDING_DIMENSIONS: z.coerce
    .number()
    .int()
    .refine((value) => value === 512, "must be 512 to match reference_image.embedding")
    .default(512),
  // Gemini is the real provider. `fixture` exists only for local/CI workflow
  // tests; it must not be used to populate a production reference corpus.
  EMBEDDING_PROVIDER: z.enum(["gemini", "fixture"]).default("gemini"),
  BLOB_READ_WRITE_TOKEN: z.string().min(1),
  NEXT_PUBLIC_APP_URL: z.url(),
});

export type Env = z.infer<typeof envSchema>;

export function parseEnv(source: NodeJS.ProcessEnv): Env {
  const parsed = envSchema.safeParse(source);

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "environment"}: ${issue.message}`)
      .join("\n");

    throw new Error(`Invalid environment variables:\n${details}`);
  }

  return parsed.data;
}

export const env = parseEnv(process.env);
