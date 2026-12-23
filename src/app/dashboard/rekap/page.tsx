import { desc, eq, inArray } from "drizzle-orm";
import Link from "next/link";
import { db } from "@/db";
import { attendanceRecords as r, auditLogs as a } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { closeExpired, percent, recap, wib } from "@/lib/core";

// Nomor hari menurut WIB, untuk menghitung sisa hari kalender
const dayWib = (t: number) => Math.floor((t + 7 * 3600_000) / 86400_000);

export default async function Page() {
  await requireUser();
  await closeExpired();
  const data = [await recap("pengurus"), await recap("anggota")];
  const logs = await db.select({ id: a.id, at: a.createdAt, action: a.action, name: r.participantName })
    .from(a).innerJoin(r, eq(a.attendanceRecordId, r.id)).orderBy(desc(a.createdAt)).limit(5);

  const now = Date.now();
  const n = (list: (string | null)[], c: string) => list.filter((m) => m === c).length;
  const all = data.flatMap((d) => d.rows.flatMap((x) => x.marks)).filter(Boolean);
  const sessions = [...new Map(data.flatMap((d) => d.sessions).map((s) => [s.id, s])).values()];

  const active = sessions
    .filter((s) => s.status === "published" && s.opensAt!.getTime() <= now && s.closesAt!.getTime() > now)
    .sort((x, y) => x.closesAt!.getTime() - y.closesAt!.getTime());
  const activeRecords = active.length
    ? await db.select({ sessionId: r.sessionId, status: r.attendanceStatus }).from(r)
        .where(inArray(r.sessionId, active.map((s) => s.id)))
    : [];

  const cards = active.map((s) => {
    const list = activeRecords.filter((x) => x.sessionId === s.id);
    const total = list.length;
    const hadir = list.filter((x) => x.status === "H").length;
    const kosong = list.filter((x) => !x.status).length;
    const days = dayWib(s.closesAt!.getTime()) - dayWib(now);
    const minutes = Math.ceil((s.closesAt!.getTime() - now) / 60_000);
    const left = days > 0 ? `${days} hari` : minutes >= 60 ? `${Math.floor(minutes / 60)} jam` : `${minutes} menit`;
    const info = [["Total peserta", total], ["Peserta hadir", hadir], ["Belum hadir", total - hadir], ["Sisa waktu", left]];
    return (
      <li key={s.id} className="card min-w-0 space-y-4 !p-4 md:!p-6">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link href={`/dashboard/kegiatan/${s.id}`} className="break-words text-lg font-bold text-emerald-900 hover:underline md:text-2xl">{s.title}</Link>
            <p className="text-xs text-gray-500 md:text-sm"><span className="capitalize">{s.category}</span> · {wib(s.opensAt)} sampai {wib(s.closesAt)}</p>
          </div>
          <span className="badge shrink-0">● Berlangsung</span>
        </div>

        <div>
          <div className="flex items-end justify-between gap-2">
            <span className="font-semibold">Kehadiran</span>
            <span className="text-4xl font-bold text-emerald-700 md:text-6xl">{percent(hadir, total)}</span>
          </div>
          <div role="progressbar" aria-label={`Kehadiran ${s.title}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={total ? Math.round((hadir / total) * 100) : 0} className="mt-2 h-5 overflow-hidden rounded-full bg-emerald-50 md:h-7">
            <div className="h-full rounded-full bg-gradient-to-r from-emerald-800 to-emerald-400 transition-all" style={{ width: percent(hadir, total) }} />
          </div>
          <p className="mt-2 text-sm text-gray-600">{hadir} dari {total} peserta hadir, {kosong} belum mengisi.</p>
        </div>

        <dl className="grid grid-cols-2 gap-2 text-center md:grid-cols-4">
          {info.map(([k, v]) => (
            <div key={k} className="rounded-xl bg-emerald-50 p-3">
              <dt className="text-xs text-gray-500">{k}</dt>
              <dd className="text-2xl font-bold text-emerald-900">{v}</dd>
            </div>
          ))}
        </dl>
      </li>
    );
  });

  const metrics = [
    ["Kehadiran", percent(n(all, "H"), all.length), "dari status terisi"],
    ["Kegiatan", sessions.length, `${active.length} sedang berlangsung`],
    ["Pengurus", data[0].rows.filter((x) => x.isActive && x.category === "pengurus").length, "aktif"],
    ["Anggota", data[1].rows.filter((x) => x.isActive && x.category === "anggota").length, "aktif"],
  ];

  return (
    <main className="mx-auto max-w-6xl space-y-4 p-3 md:p-6">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div><h1 className="text-2xl font-bold">Dashboard</h1><p className="text-sm text-gray-600">Ringkasan seluruh kegiatan tercatat</p></div>
        <div className="flex gap-2 text-sm font-semibold">
          <Link href="/dashboard/kegiatan" className="rounded-xl bg-emerald-700 px-3 py-2.5 text-white hover:bg-emerald-800">+ Kegiatan</Link>
          <Link href="/dashboard/peserta" className="btn-ghost rounded-xl px-3 py-2.5">+ Peserta</Link>
        </div>
      </header>

      <dl className="grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
        {metrics.map(([k, v, note]) => (
          <div key={k} className="card border-l-4 !border-l-emerald-600 transition hover:shadow-md">
            <dt className="text-xs text-gray-500">{k}</dt><dd className="text-2xl font-bold text-emerald-800">{v}</dd><dd className="text-xs text-gray-500">{note}</dd>
          </div>
        ))}
      </dl>

      <section>
        <h2 className="mb-2 text-lg font-bold">Kegiatan Sedang Berlangsung</h2>
        {!cards.length ? (
          <div className="card text-sm text-gray-600">Tidak ada kegiatan yang sedang dibuka. <Link href="/dashboard/kegiatan" className="font-semibold text-emerald-700 underline">Buat atau terbitkan kegiatan</Link>.</div>
        ) : (
          <>
            <ul className="space-y-3">{cards.slice(0, 3)}</ul>
            {cards.length > 3 && (
              <details className="mt-2">
                <summary className="font-semibold text-emerald-700">Lihat semua ({cards.length})</summary>
                <ul className="space-y-3">{cards.slice(3)}</ul>
              </details>
            )}
          </>
        )}
      </section>

      <section className="card">
        <h2 className="font-bold">Perubahan terbaru</h2>
        {!logs.length && <p className="text-sm text-gray-500">Belum ada perubahan.</p>}
        <ol className="mt-2 ml-1 space-y-2 border-l-2 border-emerald-200">
          {logs.map((l) => <li key={l.id} className="relative pl-4 text-sm before:absolute before:-left-[5px] before:top-1.5 before:size-2 before:rounded-full before:bg-gold"><b>{l.name}</b>: {l.action}<span className="block text-xs text-gray-500">{wib(l.at)}</span></li>)}
        </ol>
      </section>

      {data.map((d, i) => (
        <details key={i} className="card" open={!i}>
          <summary className="font-bold">Rekap {i ? "anggota" : "pengurus"} <span className="badge">{d.rows.length}</span></summary>
          <table className="tbl compact">
            <thead><tr>{["Nama", "H", "I", "S", "A", "%"].map((h) => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>{d.rows.map((x) => {
              const m = x.marks.filter(Boolean);
              return <tr key={x.id}><td className="font-medium">{x.name}</td>{["H", "I", "S", "A"].map((c) => <td key={c}>{n(m, c)}</td>)}<td><span className="badge">{percent(n(m, "H"), m.length)}</span></td></tr>;
            })}</tbody>
          </table>
        </details>
      ))}
    </main>
  );
}