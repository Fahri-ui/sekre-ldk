import { createHash, createHmac } from "node:crypto";
import { and, asc, eq, inArray, isNull, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { attendanceRecords as r, attendanceSessions as s, auditLogs, participants as p } from "@/db/schema";

// Token diturunkan dari AUTH_SECRET: link bisa ditampilkan ulang, database hanya menyimpan hash
export const tokenFor = (id: string) => createHmac("sha256", process.env.AUTH_SECRET!).update(id).digest("base64url");
export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");
export const wib = (d: Date | null) =>
  d ? d.toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" }) : "-";
export const percent = (h: number, total: number) => (total ? Math.round((h / total) * 100) : 0) + "%";

// Idempotent: hanya sesi yang baru ditutup yang NULL-nya menjadi Alfa (data import tidak tersentuh)
export async function closeExpired() {
  return db.transaction(async (tx) => {
    const done = await tx.update(s).set({ status: "closed" })
      .where(and(eq(s.status, "published"), lte(s.closesAt, sql`now()`))).returning({ id: s.id });
    if (done.length)
      await tx.update(r).set({ attendanceStatus: "A", source: "auto" })
        .where(and(inArray(r.sessionId, done.map((d) => d.id)), isNull(r.attendanceStatus)));
    return done.length;
  });
}

export async function createActivity(userId: string, v: {
  title: string; category: "pengurus" | "anggota" | "semua"; eventDate: string; opensAt: Date; closesAt: Date;
}) {
  const id = crypto.randomUUID();
  await db.transaction(async (tx) => {
      const people = await tx.select().from(p).where(and(
        v.category === "semua" ? undefined : eq(p.category, v.category), eq(p.isActive, true)));
    await tx.insert(s).values({ ...v, id, createdBy: userId, tokenHash: hashToken(tokenFor(id)) });
    if (people.length)
      await tx.insert(r).values(people.map((x) => ({
        sessionId: id, participantId: x.id, participantName: x.name,
        participantIdentifier: (x.nim ?? x.memberCode)!, participantPosition: x.position,
      })));
  });
  return id;
}

export async function findByToken(token: string) {
  const [row] = await db.select().from(s).where(eq(s.tokenHash, hashToken(token)));
  return row;
}

export const isOpen = (x: typeof s.$inferSelect) =>
  x.status === "published" && new Date() >= x.opensAt! && new Date() < x.closesAt!;

// Abaikan huruf besar/kecil, tanda baca, spasi ganda, dan gelar setelah koma
const normName = (v: string) => v.split(",")[0].toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

export async function submit(token: string, name: string, status: string, reason: string) {
  const session = await findByToken(token);
  if (!session || !isOpen(session)) return "tutup";
  if (!["H", "I", "S", "A"].includes(status)) return "status";
  if (status === "I" && !reason.trim()) return "alasan";
  const list = await db.select({ id: r.id, name: r.participantName }).from(r).where(eq(r.sessionId, session.id));
  const found = list.filter((x) => normName(x.name) === normName(name));
  if (!found.length) return "identitas";
  if (found.length > 1) return "kembar";
  // Syarat status NULL di query yang sama mencegah absensi ganda
  const saved = await db.update(r)
    .set({ attendanceStatus: status, reason: reason.trim().slice(0, 500) || null, source: "link", submittedAt: new Date() })
    .where(and(eq(r.id, found[0].id), isNull(r.attendanceStatus))).returning({ id: r.id });
  return saved.length ? "ok" : "ganda";
}

export async function correct(userId: string, recordId: string, v: {
  status: string | null; reason: string; name: string; position: string; note: string;
}) {
  await db.transaction(async (tx) => {
    const [old] = await tx.select().from(r).where(eq(r.id, recordId)).for("update");
    const next = {
      attendanceStatus: v.status, reason: v.reason || null,
      participantName: v.name, participantPosition: v.position || null, source: "sekretaris",
    };
    await tx.update(r).set(next).where(eq(r.id, recordId));
    await tx.insert(auditLogs).values({ userId, attendanceRecordId: recordId, action: "koreksi", oldValue: old, newValue: { ...next, alasanPerubahan: v.note } });
  });
}

export async function cancel(userId: string, sessionId: string) {
  await db.transaction(async (tx) => {
    const [old] = await tx.select().from(s).where(eq(s.id, sessionId)).for("update");
    if (!old || old.status === "cancelled") return;
    await tx.update(s).set({ status: "cancelled" }).where(eq(s.id, sessionId));
    const rows = await tx.select({ id: r.id }).from(r).where(eq(r.sessionId, sessionId));
    if (rows.length)
      await tx.insert(auditLogs).values(rows.map((x) => ({
        userId, attendanceRecordId: x.id, action: "batal", oldValue: { status: old.status }, newValue: { status: "cancelled" },
      })));
  });
}

// Data untuk rekap dan export: hanya kegiatan closed/published
export async function recap(category: "pengurus" | "anggota") {
  const sessions = await db.select().from(s)
    .where(and(inArray(s.category, [category, "semua"]), inArray(s.status, ["closed", "published"])))
    .orderBy(asc(s.eventDate), asc(s.opensAt));
  const people = await db.select().from(p).orderBy(asc(p.name));
  const records = sessions.length
    ? await db.select().from(r).where(inArray(r.sessionId, sessions.map((x) => x.id))) : [];
  const map = new Map(records.map((x) => [x.participantId + x.sessionId, x.attendanceStatus]));
  const rows = people
    .map((x) => ({
      ...x,
      marks: sessions.map((q) => q.category === "semua" && x.category !== category ? null : map.get(x.id + q.id) ?? null),
    }))
    .filter((x) => (x.category === category && x.isActive) || x.marks.some(Boolean));
  return { sessions, rows };
}