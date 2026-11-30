import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const validEnv = {
  NODE_ENV: "test" as const,
  DATABASE_URL: "postgresql://user:password@localhost:5432/parakh",
  DATABASE_URL_UNPOOLED: "postgresql://user:password@localhost:5432/parakh",
  BETTER_AUTH_SECRET: "a".repeat(32),
  BETTER_AUTH_URL: "http://localhost:3000",
  ADMIN_EMAIL: "",
  GEMINI_API_KEY: "test-key",
  VISION_MODEL: "gemini-3.8-flash",
  VISION_PROVIDER: "gemini",
  EMBEDDING_MODEL: "gemini-embedding-2",
  EMBEDDING_DIMENSIONS: "512",
  BLOB_READ_WRITE_TOKEN: "test-token",
  NEXT_PUBLIC_APP_URL: "http://localhost:3000",
};

function stubValidEnv() {
  for (const [key, value] of Object.entries(validEnv)) {
    vi.stubEnv(key, value);
  }
}

describe("parseEnv", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("accepts a complete environment and coerces the dimensions", async () => {
    stubValidEnv();
    vi.resetModules();

    const { parseEnv } = await import("@/env");
    const parsed = parseEnv(validEnv);

    expect(parsed.EMBEDDING_DIMENSIONS).toBe(512);
    expect(parsed.EMBEDDING_PROVIDER).toBe("gemini");
    expect(parsed.ADMIN_EMAIL).toBeUndefined();
  });

  it("names the missing variables", async () => {
    stubValidEnv();
    vi.resetModules();

    const { parseEnv } = await import("@/env");
    const empty = {} as NodeJS.ProcessEnv;

    expect(() => parseEnv(empty)).toThrow(/DATABASE_URL/);
    expect(() => parseEnv(empty)).toThrow(/BETTER_AUTH_SECRET/);
  });
});
