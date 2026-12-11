import "server-only";
import { setDefaultResultOrder } from "node:dns";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "@/env";
import * as schema from "./schema";

// Prefer IPv4 on dual-stack hosts so flaky IPv6 routes do not stall or fail DNS.
setDefaultResultOrder("ipv4first");

type SqlClient = ReturnType<typeof postgres>;

const globalForDb = globalThis as unknown as { parakhSql?: SqlClient };

const sql =
  globalForDb.parakhSql ??
  postgres(env.DATABASE_URL, {
    prepare: false,
    max: env.NODE_ENV === "production" ? 1 : 5,
    idle_timeout: 60,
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
