import "dotenv/config";
import { config } from "dotenv";
import { readFileSync, readdirSync } from "node:fs";
import { Pool } from "pg";
config({ path: ".env.local", override: true });
if (!process.env.DATABASE_URL) throw new Error("Configure DATABASE_URL em .env.local");
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
try {
  for (const arquivo of readdirSync("sql").filter(f => f.endsWith(".sql")).sort())
    await pool.query(readFileSync(`sql/${arquivo}`, "utf8"));
  console.log("Banco inicializado com sucesso.");
} finally { await pool.end(); }
