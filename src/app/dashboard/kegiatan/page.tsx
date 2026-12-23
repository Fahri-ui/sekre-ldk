import { desc, eq, inArray, sql } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { attendanceRecords as r, attendanceSessions as s, auditLogs as a } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { closeExpired, createActivity } from "@/lib/core";
import { Icon } from "../ui";

const input = z.object({
  title: z.string().trim().min(1).max(200),
  category: z.enum(["pengurus", "anggota", "semua"]),
  eventDate: z.iso.date(),
  opensAt: z.string().min(16), closesAt: z.string().min(16),
});

const badge = {
  draft: "bg-gray-100 text-gray-700",
  published: "bg-emerald-100 text-emerald-800",
  closed: "bg-amber-100 text-amber-800",
  cancelled: "bg-red-100 text-red-700",
};

async function create(form: FormData) {
  "use server";
  const userId = await requireUser();
  const v = input.safeParse(Object.fromEntries(form));
  if (!v.success) redirect("/dashboard/kegiatan?error=1");
  // input datetime-local dibaca sebagai WIB
  const opensAt = new Date(v.data.opensAt + "+07:00"), closesAt = new Date(v.data.closesAt + "+07:00");
  if (!(closesAt > opensAt) || closesAt <= new Date()) redirect("/dashboard/kegiatan?error=1");
  const id = await createActivity(userId, { ...v.data, opensAt, closesAt });
  redirect(`/dashboard/kegiatan/${id}`);
}

async function deleteActivity(id: string) {
  "use server";
  await requireUser();
  if (!z.uuid().safeParse(id).success) redirect("/dashboard/kegiatan?deleteError=1");
  const deleted = await db.transaction(async (tx) => {
    const records = await tx.select({ id: r.id }).from(r).where(eq(r.sessionId, id));
    if (records.length) {
      await tx.delete(a).where(inArray(a.attendanceRecordId, records.map((record) => record.id)));
    }
    await tx.delete(r).where(eq(r.sessionId, id));
    return tx.delete(s).where(eq(s.id, id)).returning({ id: s.id });
  });
  if (!deleted.length) redirect("/dashboard/kegiatan?deleteError=1");
  redirect("/dashboard/kegiatan");
}

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string; deleteError?: string }> }) {
  await requireUser();
  await closeExpired();
  const count = (c: string) => sql<number>`count(*) filter (where ${r.attendanceStatus} = ${c})::int`;
  const rows = await db.select({
    id: s.id, title: s.title, category: s.category, date: s.eventDate, status: s.status,
    h: count("H"), i: count("I"), s: count("S"), a: count("A"),
  }).from(s).leftJoin(r, eq(r.sessionId, s.id)).groupBy(s.id).orderBy(desc(s.eventDate));
  const { error, deleteError } = await searchParams;
  return (
    <main className="space-y-4 p-3 md:p-6">
      <header>
        <h1 className="text-2xl font-bold">Kegiatan</h1>
        <p className="text-sm text-gray-600">{rows.length} kegiatan tercatat</p>
      </header>
      {deleteError && <p role="alert" className="text-red-700">Kegiatan tidak ditemukan atau tidak dapat dihapus.</p>}
      <details className="card" open={!!error}>
        <summary className="font-semibold text-emerald-800">+ Buat kegiatan baru</summary>
        <form action={create} className="mt-3 grid max-w-2xl gap-3 sm:grid-cols-2">
          {error && <p role="alert" className="text-red-700 sm:col-span-2">Lengkapi data. Waktu tutup harus setelah waktu buka dan belum lewat.</p>}
          <label className="block sm:col-span-2">Judul<input name="title" required /></label>
          <label className="block">Kategori<select name="category"><option value="pengurus">Pengurus</option><option value="anggota">Anggota</option><option value="semua">Semua</option></select></label>
          <label className="block">Tanggal<input type="date" name="eventDate" required /></label>
          <label className="block">Buka (WIB)<input type="datetime-local" name="opensAt" required /></label>
          <label className="block">Tutup (WIB)<input type="datetime-local" name="closesAt" required /></label>
          <button className="sm:col-span-2">Buat kegiatan</button>
        </form>
      </details>
      {!rows.length && <p className="card">Belum ada kegiatan.</p>}
      <ul className="grid grid-cols-3 gap-2 md:grid-cols-4 lg:grid-cols-6 lg:gap-3">
        {rows.map((x) => (
          <li key={x.id} className="card flex min-w-0 flex-col gap-1.5 !p-2 transition hover:shadow-md lg:!p-3">
            <div className="flex items-start justify-between gap-1">
              <span className={`self-start rounded-full px-2 py-0.5 text-[10px] font-semibold ${badge[x.status]}`}>{x.status}</span>
              <button type="button" popoverTarget={`hapus-${x.id}`} title="Hapus kegiatan" aria-label={`Hapus kegiatan ${x.title}`} className="!flex !size-8 !min-h-0 shrink-0 items-center justify-center !rounded-lg !bg-red-50 !p-0 !text-red-700 hover:!bg-red-100">
                <Icon name="trash" />
              </button>
            </div>
            <Link href={`/dashboard/kegiatan/${x.id}`} className="flex flex-1 flex-col gap-1.5">
              <h2 title={x.title} className="line-clamp-2 break-words text-xs font-bold text-emerald-900 lg:text-sm">{x.title}</h2>
              <p className="text-[10px] text-gray-500 lg:text-xs">{x.date.split("-").reverse().join("/")}<span className="block capitalize">{x.category}</span></p>
              <dl className="mt-auto grid grid-cols-2 gap-1 text-center text-[11px]">
                {([["H", x.h], ["I", x.i], ["S", x.s], ["A", x.a]] as const).map(([k, v]) => (
                  <div key={k} className="flex justify-center gap-1 rounded-md bg-emerald-50 py-0.5"><dt className="text-gray-500">{k}</dt><dd className="font-bold">{v}</dd></div>
                ))}
              </dl>
            </Link>
            <div id={`hapus-${x.id}`} popover="auto" className="m-auto w-72 rounded-2xl bg-white p-4 shadow-2xl backdrop:bg-black/40">
              <p className="mb-3 text-sm">Hapus <b>{x.title}</b>? Data absensi dan riwayat perubahan juga akan dihapus permanen.</p>
              <div className="flex justify-end gap-2">
                <button type="button" popoverTarget={`hapus-${x.id}`} popoverTargetAction="hide" className="!bg-emerald-50 !text-emerald-800">Kembali</button>
                <form action={deleteActivity.bind(null, x.id)}><button className="!bg-red-700">Hapus permanen</button></form>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}