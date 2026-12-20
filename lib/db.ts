import { Pool, type PoolClient } from "pg";

declare global { var ppadvPool: Pool | undefined; }
function createPool(): Pool {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL não configurada.");
  return new Pool({ connectionString: process.env.DATABASE_URL, max: 10, idleTimeoutMillis: 30000 });
}
let pool: Pool | undefined;

export function getDb(): Pool {
  pool ??= globalThis.ppadvPool ?? createPool();
  if (process.env.NODE_ENV !== "production") globalThis.ppadvPool = pool;
  return pool;
}
export type DbClient = PoolClient;
