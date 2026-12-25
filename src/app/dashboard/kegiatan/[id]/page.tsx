import { and, asc, desc, eq } from "drizzle-orm";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { attendanceRecords as r, attendanceSessions as s, auditLogs as a } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { cancel, closeExpired, correct, percent, tokenFor, wib } from "@/lib/core";
import { RecordList, ShareLink } from "./Tools";

async function publish(id: string) {
  "use server";
  await requireUser();
  await db.update(s).set({ status: "published" }).where(and(eq(s.id, id), eq(s.status, "draft")));
  redirect(`/dashboard/kegiatan/${id}`);
}

async function cancelIt(id: string) {
  "use server";
  await cancel(await requireUser(), id);
  redirect(`/dashboard/kegiatan/${id}`);
}

async function save(sessionId: string, recordId: string, form: FormData) {
  "use server";
  const userId = await requireUser();
  const f = (k: string) => String(form.get(k) ?? "").trim();
  const status = ["H", "I", "S", "A"].includes(f("status")) ? f("status") : null;
  if (!f("note") || !f("name") || (status === "I" && !f("reason")))
    redirect(`/dashboard/kegiatan/${sessionId}?error=1`);
  await correct(userId, recordId, { status, reason: f("reason"), name: f("name").slice(0, 150), position: f("position").slice(0, 100), note: f("note") });
  redirect(`/dashboard/kegiatan/${sessionId}`);
}

const stateLabel = { draft: "Draft", published: "Terbit", closed: "Ditutup", cancelled: "Dibatalkan" };
const marks = [
  ["H", "Hadir", "bg-emerald-100 text-emerald-800"],
  ["I", "Izin", "bg-amber-100 text-amber-800"],
  ["S", "Sakit", "bg-sky-100 text-sky-800"],
  ["A", "Alfa", "bg-red-100 text-red-700"],
] as const;

export default async function Page({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }>;
}) {
  await requireUser();
  await closeExpired();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [x] = await db.select().from(s).where(eq(s.id, id));
  if (!x) notFound();
  const records = await db.select().from(r).where(eq(r.sessionId, id)).orderBy(asc(r.participantName));
  const logs = await db.select({ log: a, name: r.participantName }).from(a)
    .innerJoin(r, eq(a.attendanceRecordId, r.id)).where(eq(r.sessionId, id)).orderBy(desc(a.createdAt)).limit(100);
  const h = await headers();
  const link = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}/a/${tokenFor(id)}`;
  const count = (code: string) => records.filter((p) => p.attendanceStatus === code).length;
  const rate = percent(count("H"), records.length);

  return (
    <main className="mx-auto max-w-6xl space-y-4 p-3 md:p-6">

      <header className="space-y-3 rounded-3xl bg-gradient-to-br from-emerald-700 to-emerald-950 p-5 text-white shadow-lg md:p-7">
        <span className="inline-block rounded-full border border-gold/60 px-3 py-0.5 text-xs text-gold">{stateLabel[x.status]}</span>
        <h1 className="break-words text-2xl font-bold !text-white md:text-3xl">{x.title}</h1>
        <p className="text-sm text-emerald-100"><span className="capitalize">{x.category}</span> · {x.eventDate.split("-").reverse().join("/")}<br />Buka {wib(x.opensAt)}, tutup {wib(x.closesAt)}</p>
        <div className="flex items-end justify-between gap-2">
          <p className="text-sm">{count("H")} dari {records.length} peserta hadir</p>
          <b className="text-4xl text-gold">{rate}</b>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-gold" style={{ width: rate }} /></div>
        <dl className="grid grid-cols-4 gap-2">
          {marks.map(([code, label, color]) => (
            <div key={code} className={`rounded-2xl p-2 text-center ${color}`}>
              <dt className="text-xs">{label}</dt><dd className="text-xl font-bold">{count(code)}</dd>
            </div>
          ))}
        </dl>
      </header>

      {x.status === "published" && <ShareLink link={link} title={x.title} />}

      <div className="flex flex-wrap gap-2">
        {x.status === "draft" && <form action={publish.bind(null, id)}><button>Terbitkan</button></form>}
        {x.status !== "cancelled" && (
          <>
            <button type="button" popoverTarget="batal" className="!bg-red-50 !text-red-700">Batalkan kegiatan</button>
            <div id="batal" popover="auto" className="m-auto w-72 rounded-2xl p-4 shadow-2xl backdrop:bg-black/40">
              <p className="mb-3">Batalkan <b>{x.title}</b>? Link tidak bisa dipakai dan kegiatan keluar dari rekap.</p>
              <div className="flex justify-end gap-2">
                <button type="button" popoverTarget="batal" popoverTargetAction="hide" className="!bg-emerald-50 !text-emerald-800">Kembali</button>
                <form action={cancelIt.bind(null, id)}><button className="!bg-red-700">Ya, batalkan</button></form>
              </div>
            </div>
          </>
        )}
      </div>

      {(await searchParams).error && <p role="alert" className="text-red-700">Alasan perubahan wajib diisi. Status Izin juga wajib punya alasan izin.</p>}

      <section>
        <h2 className="mb-2 font-bold">Peserta ({records.length})</h2>
        <RecordList>
          {records.map((p) => {
            const m = marks.find(([code]) => code === p.attendanceStatus);
            return (
              <li key={p.id} data-search={`${p.participantName} ${p.participantIdentifier}`.toLowerCase()} data-status={p.attendanceStatus ?? "-"} className="card">
                <details>
                  <summary className="flex cursor-pointer list-none items-center gap-3">
                    <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-emerald-700 font-semibold text-white">{p.participantName[0]}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{p.participantName}</span>
                      <span className="block text-xs text-gray-500">{p.participantIdentifier} · ketuk untuk ubah</span>
                      {p.reason && <span className="block break-words text-xs text-amber-800">{p.reason}</span>}
                    </span>
                    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${m?.[2] ?? "bg-gray-100 text-gray-600"}`}>{m?.[1] ?? "Kosong"}</span>
                  </summary>
                  <form action={save.bind(null, id, p.id)} className="mt-3 space-y-2 border-t border-emerald-900/10 pt-3">
                    <label className="block">Status<select name="status" defaultValue={p.attendanceStatus ?? ""}>
                      <option value="">Kosongkan</option><option value="H">Hadir</option><option value="I">Izin</option><option value="S">Sakit</option><option value="A">Alfa</option></select></label>
                    <label className="block">Alasan izin<input name="reason" defaultValue={p.reason ?? ""} /></label>
                    <label className="block">Nama<input name="name" defaultValue={p.participantName} /></label>
                    <label className="block">Jabatan<input name="position" defaultValue={p.participantPosition ?? ""} /></label>
                    <label className="block">Alasan perubahan<input name="note" required /></label>
                    <button className="w-full">Simpan koreksi</button>
                  </form>
                </details>
              </li>
            );
          })}
        </RecordList>
      </section>

      <details className="card">
        <summary className="font-bold">Riwayat perubahan <span className="badge">{logs.length}</span></summary>
        {!logs.length && <p className="text-sm text-gray-500">Belum ada perubahan.</p>}
        <ol className="ml-1 mt-2 space-y-2 border-l-2 border-emerald-200">
          {logs.map(({ log, name }) => {
            const before = log.oldValue as { attendanceStatus?: string };
            const after = log.newValue as { attendanceStatus?: string; alasanPerubahan?: string };
            return (
              <li key={log.id} className="pl-3 text-sm">
                <b>{name}</b>: {log.action}
                {log.action === "koreksi" && ` ${before.attendanceStatus ?? "kosong"} menjadi ${after.attendanceStatus ?? "kosong"} (${after.alasanPerubahan})`}
                <span className="block text-xs text-gray-500">{wib(log.createdAt)}</span>
              </li>
            );
          })}
        </ol>
      </details>
    </main>
  );
}