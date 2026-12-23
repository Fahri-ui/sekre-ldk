// Memindahkan Excel lama ke database: peserta + kegiatan (closed). Sel kosong tetap NULL.
import { randomInt, randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";
import ExcelJS from "exceljs";

export async function importExcel(db, file) {
  if ((await db.query("SELECT 1 FROM participants LIMIT 1")).rows.length)
    throw new Error("Import dibatalkan: tabel peserta sudah berisi data.");
  const user = (await db.query("SELECT id FROM users LIMIT 1")).rows[0];
  if (!user) throw new Error("Jalankan dulu: npm run buat-sekretaris");
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(file);
  const seen = new Set(), warnings = [];
  for (const cat of ["pengurus", "anggota"]) {
    const ws = wb.getWorksheet(cat === "pengurus" ? "Absensi Pengurus" : "Absensi Anggota");
    const text = (r, c) => String(ws.getCell(r, c).text ?? "").trim();
    const people = [];
    for (let row = 7; typeof ws.getCell(row, 1).value === "number"; row++) {
      const name = text(row, 2);
      let nim = null, code = null, position = null;
      if (cat === "pengurus") {
        nim = text(row, 3); position = text(row, 4);
        if (!nim || nim === "-" || seen.has(nim)) {
          const temp = `CEK-${row}`;
          warnings.push(`${name}: NIM "${nim}" kosong/ganda, sementara diisi ${temp}. Perbaiki di menu Peserta.`);
          nim = temp;
        }
        seen.add(nim);
      } else {
        do code = "AG-" + Array.from({ length: 5 }, () => "23456789ABCDEFGHJKMNPQRSTUVWXYZ"[randomInt(31)]).join("");
        while (seen.has(code));
        seen.add(code);
      }
      const id = randomUUID();
      await db.query("INSERT INTO participants (id,name,category,nim,member_code,position) VALUES ($1,$2,$3,$4,$5,$6)",
        [id, name, cat, nim, code, position]);
      people.push({ id, row, name, ident: nim ?? code, position });
    }
    for (let col = cat === "pengurus" ? 5 : 3; col <= ws.columnCount; col++) {
      const m = text(6, col).match(/^(\d{2})\/(\d{2})\/(\d{4})\s+(.+)$/);
      if (!m) continue;
      const sid = randomUUID();
      await db.query("INSERT INTO attendance_sessions (id,created_by,title,category,event_date,status) VALUES ($1,$2,$3,$4,$5,'closed')",
        [sid, user.id, m[4], cat, `${m[3]}-${m[2]}-${m[1]}`]);
      for (const p of people) {
        const v = text(p.row, col).toUpperCase();
        await db.query(`INSERT INTO attendance_records (session_id,participant_id,participant_name,participant_identifier,participant_position,attendance_status,source)
          VALUES ($1,$2,$3,$4,$5,$6,'import')`, [sid, p.id, p.name, p.ident, p.position, ["H", "I", "S", "A"].includes(v) ? v : null]);
      }
    }
  }
  return warnings;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { Pool } = await import("@neondatabase/serverless");
  (await import("@next/env")).default.loadEnvConfig(process.cwd(), true);
  if (!process.argv[2]) throw new Error('Pakai: npm run import-excel -- "path/file.xlsx"');
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const warnings = await importExcel(client, process.argv[2]);
    await client.query("COMMIT");
    console.log(["Import selesai.", ...warnings].join("\n"));
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
    await pool.end();
  }
}
