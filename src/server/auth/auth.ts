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
    // The header and the footer read the session on every page. A signed copy
    // in a cookie makes that read free instead of a database round trip. The
    // copy lasts five minutes, so a revoked session can stay valid that long.
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60,
    },
  },
  advanced: {
    // Follow the scheme of the public URL. A browser drops a Secure cookie on
    // http, so a production build served on http would never keep a session.
    useSecureCookies: env.BETTER_AUTH_URL.startsWith("https://"),
  },
  // Must be the last plugin: it wires Better Auth's cookies into Next.js
  // `cookies()` for Server Actions and Route Handlers.
  plugins: [nextCookies()],
});
