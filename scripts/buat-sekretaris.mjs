// Membuat atau mereset akun sekretaris
import { neon } from "@neondatabase/serverless";
import env from "@next/env";
import bcrypt from "bcryptjs";

env.loadEnvConfig(process.cwd(), true);
const { DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!DATABASE_URL || !ADMIN_EMAIL || (ADMIN_PASSWORD ?? "").length < 8)
  throw new Error("Isi DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD (min. 8 karakter) di .env.local");

const sql = neon(DATABASE_URL);
const hash = await bcrypt.hash(ADMIN_PASSWORD, 12);
await sql`INSERT INTO users (name, email, password_hash)
  VALUES ('Sekretaris', ${ADMIN_EMAIL.trim().toLowerCase()}, ${hash})
  ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash`;
console.log("Akun sekretaris siap:", ADMIN_EMAIL);
