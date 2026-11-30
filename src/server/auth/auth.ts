import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { env } from "@/env";
import { db } from "@/server/db/client";
import * as schema from "@/server/db/schema";

export const auth = betterAuth({
  appName: "Parakh",
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: Array.from(new Set([env.BETTER_AUTH_URL, env.NEXT_PUBLIC_APP_URL])),
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    requireEmailVerification: false,
    autoSignIn: true,
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "buyer",
        input: false,
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  advanced: {
    // Better Auth defaults to secure cookies on HTTPS. Keep them secure in
    // production even when a proxy forwards an http origin internally.
    useSecureCookies: env.NODE_ENV === "production",
  },
  // Must be the last plugin: it wires Better Auth's cookies into Next.js
  // `cookies()` for Server Actions and Route Handlers.
  plugins: [nextCookies()],
});
