import { asc, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { participants as t } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { saveParticipant, setActive } from "@/lib/participants";
import { Icon } from "../ui";
import { Fields } from "./fields";

const order = [
  /pembina/, /^ketua/, /^wakil/,
  /sekretaris\s*1/, /sekretaris\s*2/, /sekretaris\s*3/,
  /bendahara\s*1/, /bendahara\s*2/, /bendahara\s*3/,
  /kaderisasi/, /tarbiyah/, /media/, /humas/,
];
const rank = (position: string | null) => {
  const i = order.findIndex((x) => x.test((position ?? "").trim().toLowerCase()));
  return i === -1 ? order.length : i;
};

function Table({ list, empty }: { list: (typeof t.$inferSelect)[]; empty: string }) {
  if (!list.length) return <p className="text-sm text-gray-500">{empty}</p>;
  return (
    <table className="tbl compact">
      <thead><tr><th>Nama</th><th>Status</th><th>Aksi</th></tr></thead>
      <tbody>
        {list.map((p) => (
          <tr key={p.id}>
            <td className="break-words">
              <span className="block font-medium">{p.name}</span>
              <span className="block text-xs text-gray-500">
                {p.nim ?? p.memberCode} · {p.position ?? (p.category === "pengurus" ? "Pengurus" : "Anggota")}
              </span>
            </td>
            <td><span className={`badge ${p.isActive ? "" : "!bg-gray-200 !text-gray-600"}`}>{p.isActive ? "Aktif" : "Nonaktif"}</span></td>
            <td className="w-px">
              <div className="flex gap-1">
                <button type="button" popoverTarget={`edit-${p.id}`} title="Ubah" aria-label={`Ubah ${p.name}`} className="icon-btn btn-ghost"><Icon name="edit" /></button>
                <div id={`edit-${p.id}`} popover="auto" className="m-auto max-h-[90dvh] w-[min(22rem,92vw)] overflow-y-auto rounded-2xl p-4 shadow-2xl backdrop:bg-black/40">
                  <h2 className="mb-3 font-bold">Ubah peserta</h2>
                  <form action={saveParticipant.bind(null, p.id)} className="space-y-3">
                    <Fields p={p} />
                    <div className="flex justify-end gap-2">
                      <button type="button" popoverTarget={`edit-${p.id}`} popoverTargetAction="hide" className="btn-ghost">Batal</button>
                      <button>Simpan</button>
                    </div>
                  </form>
                </div>
                {p.isActive ? (
                  <>
                    <button type="button" popoverTarget={`off-${p.id}`} title="Nonaktifkan" aria-label={`Nonaktifkan ${p.name}`} className="icon-btn !bg-red-50 !text-red-700"><Icon name="power" /></button>
                    <div id={`off-${p.id}`} popover="auto" className="m-auto w-72 rounded-2xl p-4 shadow-2xl backdrop:bg-black/40">
                      <p className="mb-3">Nonaktifkan <b>{p.name}</b>? Peserta tidak masuk kegiatan baru.</p>
                      <div className="flex justify-end gap-2">
                        <button type="button" popoverTarget={`off-${p.id}`} popoverTargetAction="hide" className="btn-ghost">Batal</button>
                        <form action={setActive.bind(null, p.id, false)}><button className="!bg-red-700">Nonaktifkan</button></form>
                      </div>
                    </div>
                  </>
                ) : (
                  <form action={setActive.bind(null, p.id, true)}><button title="Aktifkan" aria-label={`Aktifkan ${p.name}`} className="icon-btn btn-ghost"><Icon name="check" /></button></form>
                )}
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; error?: string }> }) {
  await requireUser();
  const { q = "", error } = await searchParams;
  const like = `%${q}%`;
  const rows = await db.select().from(t)
    .where(q ? or(ilike(t.name, like), ilike(t.nim, like), ilike(t.memberCode, like)) : undefined)
    .orderBy(asc(t.name));
  // urut jabatan; nama tetap A-Z di dalam jabatan yang sama
  const sorted = [...rows].sort((x, y) => rank(x.position) - rank(y.position));
  const inactive = sorted.filter((p) => !p.isActive);
  const empty = q ? "Tidak ada yang cocok." : "Belum ada peserta.";

  return (
    <main className="mx-auto max-w-6xl space-y-4 p-3 md:p-6">
      <header><h1 className="text-2xl font-bold">Peserta</h1><p className="text-sm text-gray-600">Kelola pengurus dan anggota</p></header>
      <details className="card" open={!!error}>
        <summary className="font-semibold text-emerald-800">+ Tambah peserta</summary>
        <form action={saveParticipant.bind(null, null)} className="mt-3 max-w-sm space-y-3">
          <Fields error={error} />
          <button className="w-full">Simpan peserta</button>
        </form>
      </details>
      <form className="flex items-end gap-2">
        <input name="q" defaultValue={q} placeholder="Cari nama, NIM, atau kode" aria-label="Cari peserta" />
        <button>Cari</button>
      </form>
      <div className="grid items-start gap-3 lg:grid-cols-2">
        {(["pengurus", "anggota"] as const).map((c) => {
          const list = sorted.filter((p) => p.category === c && p.isActive);
          return (
            <details key={c} className="card min-w-0" open>
              <summary className="font-bold capitalize">{c} <span className="badge">{list.length}</span></summary>
              <Table list={list} empty={empty} />
            </details>
          );
        })}
      </div>
      <details className="card min-w-0" open>
        <summary className="font-bold">Nonaktif <span className="badge !bg-gray-200 !text-gray-600">{inactive.length}</span></summary>
        <Table list={inactive} empty={q ? "Tidak ada yang cocok." : "Tidak ada peserta nonaktif."} />
      </details>
    </main>
  );
}