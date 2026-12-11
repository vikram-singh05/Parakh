const AUTH_PATHS = ["/sign-in", "/sign-up"];

/**
 * The `next` value comes from a URL or a form, so it is untrusted. Only an
 * internal path is allowed, so a link cannot send a visitor to another site or
 * back to the form they just left.
 */
export function nextPathOrNull(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const path = value.trim();

  if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) {
    return null;
  }

  const isAuthPath = AUTH_PATHS.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}?`) || path.startsWith(`${prefix}/`),
  );

  return isAuthPath ? null : path;
}

/** The path to open after sign-in, or a fallback when the value is not safe. */
export function nextPathOrDefault(value: unknown, fallback = "/account"): string {
  return nextPathOrNull(value) ?? fallback;
}
