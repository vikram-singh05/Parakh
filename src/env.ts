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
  ADMIN_EMAIL: z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z.email().optional(),
  ),
  GEMINI_API_KEY: z.string().min(1),
  VISION_MODEL: z.string().min(1),

  VISION_PROVIDER: z.enum(["gemini", "fixture"]).default("gemini"),
  EMBEDDING_MODEL: z.string().min(1),
  EMBEDDING_DIMENSIONS: z.coerce
    .number()
    .int()
    .refine((value) => value === 512, "must be 512 to match reference_image.embedding")
    .default(512),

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
