import { config } from "dotenv";
import { Pool } from "pg";
config({ path: ".env.local", override: true });
if (!process.env.DATABASE_URL) throw new Error("Configure DATABASE_URL em .env.local");
if (!process.argv.includes("--confirmar")) {
  console.error("Isto APAGA todos os dados do banco em DATABASE_URL. Rode: npm run db:reset -- --confirmar");
  process.exit(1);
}
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
try {
  await pool.query("DROP TABLE IF EXISTS historico, documentos, atendimentos, tentativas_login, sessoes, colaboradores CASCADE");
  console.log("Tabelas apagadas.");
} finally { await pool.end(); }
await import("./init-db.mjs");
