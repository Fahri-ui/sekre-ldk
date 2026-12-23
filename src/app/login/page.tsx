import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession } from "@/lib/auth";
import { PasswordField, SubmitButton } from "./Controls";
import s from "./login.module.css";

async function login(form: FormData) {
  "use server";
  const email = String(form.get("email")).trim().toLowerCase();
  const [user] = await db.select().from(users).where(eq(users.email, email));
  if (!user || !(await bcrypt.compare(String(form.get("password")), user.passwordHash)))
    redirect("/login?gagal=1");
  await createSession(user.id);
  redirect("/dashboard/rekap");
}

function Ornament() {
  return (
    <svg viewBox="0 0 200 200" className={s.ornament} fill="none" stroke="currentColor" aria-hidden="true">
      <g className={s.spin}>
        <circle cx="100" cy="100" r="96" strokeDasharray="2 6" />
        <path d="M45 45h110v110H45zM100 22l78 78-78 78-78-78z" />
      </g>
      <g className={s.spinBack}>
        <circle cx="100" cy="100" r="54" />
        <path d="M62 62h76v76H62zM100 46l54 54-54 54-54-54z" />
      </g>
      <circle cx="100" cy="100" r="14" fill="currentColor" className={s.pulse} />
    </svg>
  );
}

export default async function Login({ searchParams }: { searchParams: Promise<{ gagal?: string }> }) {
  const { gagal } = await searchParams;
  return (
    <main className={s.page}>
      <div className={s.glow} aria-hidden="true" />
      <div className={s.shell}>
        <section className={s.hero}>
          <Ornament />
          <p className={s.brand}>LDK Uswatun Hasanah</p>
          <p className={s.tagline}>Sistem Absensi Digital</p>
        </section>
        <section className={`${s.panel} ${gagal ? s.shake : ""}`}>
          <p className={s.kicker}>Portal Sekretaris</p>
          <h1 className="text-2xl font-bold">Assalamu’alaikum</h1>
          <p className={s.subtitle}>Masuk untuk mengelola kegiatan dan data LDK.</p>
          <form action={login} className="space-y-4">
            <label className="block">Email<input name="email" type="email" autoComplete="username" required /><small className="mt-1 block text-xs text-gray-500">email : sekretaris@ldk.com</small></label>
            <PasswordField />
            {gagal && <p role="alert" className="text-red-700">Email atau password salah.</p>}
            <SubmitButton />
          </form>
        </section>
      </div>
    </main>
  );
}