import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { findByToken, isOpen, submit, wib } from "@/lib/core";

const messages: Record<string, string> = {
  ok: "Absensi tersimpan. Terima kasih.", tutup: "Absensi tidak sedang dibuka.",
  identitas: "NIM atau kode tidak terdaftar pada kegiatan ini.", ganda: "Anda sudah mengisi absensi.",
  alasan: "Izin wajib disertai alasan.", status: "Pilih status kehadiran.",
  sering: "Terlalu banyak percobaan. Coba lagi satu menit lagi.",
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
  const result = limited(ip) ? "sering"
    : await submit(token, String(form.get("identifier") ?? ""), String(form.get("status") ?? ""), String(form.get("reason") ?? ""));
  redirect(`/a/${encodeURIComponent(token)}?hasil=${result}`);
}

export default async function Page({ params, searchParams }: {
  params: Promise<{ token: string }>; searchParams: Promise<{ hasil?: string }>;
}) {
  const { token } = await params;
  const { hasil } = await searchParams;
  const x = await findByToken(token);
  return (
    <main className="auth-page">
      <section className="auth-card">
        <span className="auth-kicker">LDK Uswatun Hasanah</span>
        <h1 className="text-2xl font-bold">{x?.title ?? "Link tidak ditemukan"}</h1>
        {hasil && <p role="status" className="auth-message font-medium">{messages[hasil]}</p>}
        {x && !isOpen(x) && <p className="auth-subtitle">Absensi tidak sedang dibuka. Jadwal: {wib(x.opensAt)} sampai {wib(x.closesAt)}.</p>}
        {x && isOpen(x) && hasil !== "ok" && (
          <form action={send.bind(null, token)} className="space-y-3">
            <label className="block">{x.category === "pengurus" ? "NIM" : "Kode anggota"}<input name="identifier" required /></label>
            <label className="block">Status<select name="status" required defaultValue="">
              <option value="" disabled>Pilih status</option><option value="H">Hadir</option><option value="I">Izin</option><option value="S">Sakit</option><option value="A">Alfa</option></select></label>
            <label className="block">Alasan (wajib jika Izin)<input name="reason" maxLength={500} /></label>
            <button className="w-full">Kirim absensi</button>
          </form>
        )}
      </section>
    </main>
  );
}
