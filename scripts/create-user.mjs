import { config } from "dotenv";
import { Pool } from "pg";
import { randomUUID, randomBytes, scryptSync } from "node:crypto";
config({ path: ".env.local", override: true });
const { DATABASE_URL, STAFF_NAME, STAFF_EMAIL, STAFF_PASSWORD, STAFF_ROLE } = process.env;
if (!DATABASE_URL || !STAFF_NAME || !STAFF_EMAIL || !STAFF_PASSWORD || STAFF_PASSWORD.length < 14 || !["ATENDIMENTO","ADVOGADO"].includes(STAFF_ROLE)) {
  throw new Error("Informe STAFF_NAME, STAFF_EMAIL, STAFF_PASSWORD (14+ caracteres) e STAFF_ROLE=ATENDIMENTO ou ADVOGADO em .env.local.");
}
const salt = randomBytes(16).toString("hex");
const hash = `scrypt:${salt}:${scryptSync(STAFF_PASSWORD, salt, 64).toString("hex")}`;
const pool = new Pool({ connectionString: DATABASE_URL });
try {
  await pool.query(`INSERT INTO colaboradores(id,nome,email,senha_hash,perfil) VALUES($1,$2,$3,$4,$5)
    ON CONFLICT(email) DO UPDATE SET nome=EXCLUDED.nome,senha_hash=EXCLUDED.senha_hash,perfil=EXCLUDED.perfil,ativo=true`,
    [randomUUID(), STAFF_NAME, STAFF_EMAIL.toLowerCase().trim(), hash, STAFF_ROLE]);
  console.log(`Usuário ${STAFF_ROLE} criado/atualizado: ${STAFF_EMAIL}`);
  console.log("Apague STAFF_PASSWORD de .env.local após a criação.");
} finally { await pool.end(); }
