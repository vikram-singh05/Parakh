import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "@/env";
import * as schema from "./schema";

type SqlClient = ReturnType<typeof postgres>;

const globalForDb = globalThis as unknown as { parakhSql?: SqlClient };

const sql =
  globalForDb.parakhSql ??
  postgres(env.DATABASE_URL, {
    prepare: false,
    max: 1,
    idle_timeout: 20,
    connect_timeout: 10,
  });

if (env.NODE_ENV !== "production") {
  globalForDb.parakhSql = sql;
}

export const db = drizzle(sql, { schema });
export type Database = typeof db;

export async function closeDatabase(): Promise<void> {
  await sql.end({ timeout: 5 });
}
