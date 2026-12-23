import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { attendanceRecords as r } from "@/db/schema";
import { findByToken, isOpen, submit, wib } from "@/lib/core";
import AttendanceFields from "./AttendanceFields";

const messages: Record<string, string> = {
  ok: "Absensi tersimpan. Jazakumullahu khairan.", tutup: "Absensi tidak sedang dibuka.",
  identitas: "Nama tidak ditemukan pada kegiatan ini. Pilih dari saran yang muncul.",
  kembar: "Ada lebih dari satu nama yang sama. Hubungi sekretaris.",
  ganda: "Nama ini sudah mengisi absensi.", alasan: "Izin wajib disertai alasan.",
  status: "Pilih status kehadiran.", sering: "Terlalu banyak percobaan. Coba lagi satu menit lagi.",
};

// Pembatas sederhana per instance server; longgar karena satu wifi bisa dipakai banyak orang
const hits = new Map<string, { n: number; until: number }>();
function limited(ip: string) {
  const now = Date.now(), h = hits.get(ip);
  if (!h || h.until < now) { hits.set(ip, { n: 1, until: now + 60_000 }); return false; }
  return ++h.n > 60;
}

async function send(token: string, form: FormData) {
  "use server";
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0] ?? "lokal";
  const f = (k: string) => String(form.get(k) ?? "");
  const result = limited(ip) ? "sering" : await submit(token, f("name"), f("status"), f("reason"));
  redirect(`/a/${encodeURIComponent(token)}?hasil=${result}`);
}

export default async function Page({ params, searchParams }: {
  params: Promise<{ token: string }>; searchParams: Promise<{ hasil?: string }>;
}) {
  const { token } = await params;
  const { hasil } = await searchParams;
  const x = await findByToken(token);
  const open = !!x && isOpen(x);
  const names = open
    ? (await db.select({ name: r.participantName }).from(r).where(eq(r.sessionId, x.id)).orderBy(r.participantName)).map((v) => v.name)
    : [];
  return (
    <main className="flex min-h-dvh items-start justify-center md:items-center md:p-6">
      <div className="w-full max-w-4xl overflow-hidden bg-white shadow-xl md:grid md:grid-cols-2 md:rounded-3xl">
        <header className="flex flex-col justify-center bg-gradient-to-br from-emerald-700 to-emerald-950 p-6 text-white md:p-10">
          <p className="text-sm font-semibold text-gold">LDK Uswatun Hasanah</p>
          <h1 className="mt-2 break-words text-2xl font-bold !text-white md:text-4xl">{x?.title ?? "Link tidak ditemukan"}</h1>
          {x && <p className="mt-3 text-sm text-emerald-100"><span className="capitalize">{x.category}</span><br />{wib(x.opensAt)} sampai {wib(x.closesAt)}</p>}
        </header>
        <section className="space-y-4 p-5 md:p-8">
          {hasil === "ok" ? (
            <div role="status" className="!p-6 text-center"><p className="text-5xl" aria-hidden="true">✅</p><p className="mt-3 font-bold">{messages.ok}</p></div>
          ) : (
            <>
              {hasil && <p role="alert" className="text-red-700">{messages[hasil]}</p>}
              {open ? (
                <form action={send.bind(null, token)} className="space-y-4"><AttendanceFields names={names} /></form>
              ) : <p>{x ? "Absensi tidak sedang dibuka." : "Periksa kembali link dari sekretaris."}</p>}
            </>
          )}
        </section>
      </div>
    </main>
  );
}