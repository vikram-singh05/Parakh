const AUTH_PATHS = ["/sign-in", "/sign-up"];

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

export function nextPathOrDefault(value: unknown, fallback = "/account"): string {
  return nextPathOrNull(value) ?? fallback;
}
