import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { attendanceRecords as r } from "@/db/schema";
import { findByToken, isOpen, submit, wib } from "@/lib/core";
import s from "../../login/login.module.css";
import AttendanceFields from "./AttendanceFields";
import Countdown from "./Countdown";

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
    <main className={s.page}>
      <div className={s.glow} aria-hidden="true" />
      <div className={s.shell}>
        <header className={s.hero}>
          <svg viewBox="0 0 100 100" className="size-20 text-gold md:size-40" fill="none" stroke="currentColor" aria-hidden="true">
            <g className={s.spin} style={{ transformOrigin: "50px 50px" }}>
              <circle cx="50" cy="50" r="47" strokeDasharray="2 4" />
              <path d="M24 24h52v52H24zM50 13l37 37-37 37-37-37z" />
            </g>
            <circle cx="50" cy="50" r="9" fill="currentColor" className={s.pulse} />
          </svg>
          <p className={s.tagline}>LDK Uswatun Hasanah</p>
          <h1 className="mt-1 break-words text-2xl font-bold !text-white md:text-3xl">{x?.title ?? "Link tidak ditemukan"}</h1>
          {x && <p className="mt-2 text-sm capitalize text-emerald-100">{x.category}</p>}
          {x && <p className="text-xs text-emerald-100">{wib(x.opensAt)} sampai {wib(x.closesAt)}</p>}
          {open && <Countdown end={x.closesAt!.getTime()} />}
        </header>
        <section className={`${s.panel} ${hasil && hasil !== "ok" ? s.shake : ""}`}>
          {hasil === "ok" ? (
            <div role="status" className="!p-8 text-center">
              <p className="mx-auto flex size-20 items-center justify-center rounded-full bg-emerald-600 text-4xl text-white motion-safe:animate-bounce" aria-hidden="true">✓</p>
              <p className="mt-4 font-bold">{messages.ok}</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <p className={s.kicker}>Form Absensi</p>
                {/* <p className="text-lg font-bold">Assalamu’alaikum</p> */}
              </div>
              {hasil && <p role="alert" className="text-red-700">{messages[hasil]}</p>}
              {open ? (
                <form action={send.bind(null, token)} className="space-y-4"><AttendanceFields names={names} /></form>
              ) : <p>{x ? "Absensi belum dibuka atau ditutup." : "Periksa kembali link dari sekretaris."}</p>}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}