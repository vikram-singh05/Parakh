"use server";

import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ZodError } from "zod";
import { auth } from "@/server/auth/auth";
import { promoteConfiguredAdmin } from "@/server/auth/admin";
import { requireSession } from "@/server/auth/session";
import { nextPathOrDefault } from "@/lib/next-path";
import { errorCode, logger } from "@/server/logger";
import { consumeRateLimit } from "@/server/rate-limit";
import { getIpHash } from "@/server/request-ip";
import { deleteUserData } from "./delete-account";
import {
  deleteAccountSchema,
  signInSchema,
  signUpSchema,
  type AuthFieldName,
  type AuthFormState,
} from "./schema";

const fieldNames: readonly AuthFieldName[] = ["name", "email", "password", "confirmation"];

function isFieldName(value: string): value is AuthFieldName {
  return (fieldNames as readonly string[]).includes(value);
}

function toFieldErrors(error: ZodError): AuthFormState["fieldErrors"] {
  const result: AuthFormState["fieldErrors"] = {};

  for (const issue of error.issues) {
    const key = issue.path[0];

    if (typeof key === "string" && isFieldName(key) && !result[key]) {
      result[key] = issue.message;
    }
  }

  return result;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

async function limited(
  scope: string,
  identifier: string,
  limit: number,
  windowSeconds: number,
): Promise<boolean> {
  try {
    const result = await consumeRateLimit({ scope, identifier, limit, windowSeconds });
    return !result.allowed;
  } catch (error) {
    // Authentication already depends on the same database. A temporary
    // counter failure must not make every sign-in impossible.
    logger.warn("Authentication rate limit unavailable.", {
      scope,
      reason: errorCode(error),
    });
    return false;
  }
}

export async function signUpAction(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = signUpSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return { error: null, fieldErrors: toFieldErrors(parsed.error) };
  }

  const email = normalizeEmail(parsed.data.email);
  const ipHash = await getIpHash();

  if (await limited("sign-up-ip", ipHash, 5, 60 * 60)) {
    return {
      error: "Too many accounts have been created from this connection. Try again later.",
      fieldErrors: {},
    };
  }

  try {
    const result = await auth.api.signUpEmail({
      body: {
        name: parsed.data.name,
        email,
        password: parsed.data.password,
      },
      headers: await headers(),
    });

    try {
      await promoteConfiguredAdmin(result.user.id, email);
    } catch (error) {
      // The account is valid; an operator can promote it later if this fails.
      logger.warn("Could not apply the ADMIN_EMAIL bootstrap.", { reason: errorCode(error) });
    }
  } catch (error) {
    logger.warn("Account creation failed.", { reason: errorCode(error) });
    return {
      error: "We could not create that account. If you already have one, sign in instead.",
      fieldErrors: {},
    };
  }

  redirect(nextPathOrDefault(formData.get("next")));
}

export async function signInAction(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = signInSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return { error: null, fieldErrors: toFieldErrors(parsed.error) };
  }

  const email = normalizeEmail(parsed.data.email);
  const ipHash = await getIpHash();

  if (await limited("sign-in-ip", ipHash, 10, 15 * 60)) {
    return {
      error: "Too many sign-in attempts from this connection. Wait 15 minutes and try again.",
      fieldErrors: {},
    };
  }

  if (await limited("sign-in-email", email, 5, 15 * 60)) {
    return {
      error: "Too many sign-in attempts for that account. Wait 15 minutes and try again.",
      fieldErrors: {},
    };
  }

  try {
    const result = await auth.api.signInEmail({
      body: { email, password: parsed.data.password },
      headers: await headers(),
    });

    try {
      await promoteConfiguredAdmin(result.user.id, email);
    } catch (error) {
      logger.warn("Could not apply the ADMIN_EMAIL bootstrap.", { reason: errorCode(error) });
    }
  } catch (error) {
    logger.warn("Sign-in attempt failed.", { reason: errorCode(error) });
    return {
      error: "That email and password did not match. Check both and try again.",
      fieldErrors: {},
    };
  }

  redirect(nextPathOrDefault(formData.get("next")));
}

export async function signOutAction(): Promise<void> {
  await requireSession();
  await auth.api.signOut({ headers: await headers() });
  redirect("/");
}

export async function deleteAccountAction(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const session = await requireSession();
  const parsed = deleteAccountSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return { error: null, fieldErrors: toFieldErrors(parsed.error) };
  }

  try {
    await deleteUserData(session.user.id);
  } catch (error) {
    const reference = randomUUID();
    logger.error("Account deletion failed.", {
      reference,
      reason: errorCode(error),
    });
    return {
      error: `We could not complete the deletion. Try again. Reference ${reference}.`,
      fieldErrors: {},
    };
  }

  redirect("/");
}
