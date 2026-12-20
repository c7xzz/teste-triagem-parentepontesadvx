import { config } from "dotenv";
import { Pool } from "pg";
import { randomUUID, randomBytes, scryptSync } from "node:crypto";
config({ path: ".env.local", override: true });
const { DATABASE_URL, ADMIN_SEED_EMAIL, ADMIN_SEED_PASSWORD } = process.env;
if (!DATABASE_URL || !ADMIN_SEED_EMAIL || !ADMIN_SEED_PASSWORD || ADMIN_SEED_PASSWORD.length < 14 || ADMIN_SEED_PASSWORD === "ALTERE-PARA-UMA-SENHA-FORTE") {
  throw new Error("Defina DATABASE_URL, ADMIN_SEED_EMAIL e uma ADMIN_SEED_PASSWORD exclusiva com ao menos 14 caracteres.");
}
const salt = randomBytes(16).toString("hex");
const hash = `scrypt:${salt}:${scryptSync(ADMIN_SEED_PASSWORD, salt, 64).toString("hex")}`;
const pool = new Pool({ connectionString: DATABASE_URL });
try {
  await pool.query(`INSERT INTO colaboradores(id, nome, email, senha_hash, perfil)
    VALUES ($1, 'Administrador', $2, $3, 'ADMIN')
    ON CONFLICT (email) DO UPDATE SET senha_hash = EXCLUDED.senha_hash, perfil='ADMIN', ativo=TRUE`,
    [randomUUID(), ADMIN_SEED_EMAIL.toLowerCase().trim(), hash]);
  console.log(`Acesso do administrador criado/atualizado: ${ADMIN_SEED_EMAIL}`);
  console.log("Apague ADMIN_SEED_PASSWORD do arquivo .env.local após executar.");
} finally { await pool.end(); }
