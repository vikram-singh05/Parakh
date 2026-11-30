import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

config({ path: ".env.local", quiet: true });
config({ quiet: true });

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;

if (!url) {
  throw new Error("DATABASE_URL_UNPOOLED is required for drizzle-kit generate and migrate.");
}

export default defineConfig({
  schema: [
    "./src/server/db/schema/enums.ts",
    "./src/server/db/schema/auth.ts",
    "./src/server/db/schema/crafts.ts",
    "./src/server/db/schema/specimens.ts",
    "./src/server/db/schema/inspections.ts",
    "./src/server/db/schema/rate-limit.ts",
  ],
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url },
  strict: true,
  verbose: true,
});
