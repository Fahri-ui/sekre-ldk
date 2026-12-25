import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession } from "@/lib/auth";
import { PasswordField, SubmitButton } from "./Controls";
import s from "./login.module.css";
import Image from "next/image";

async function login(form: FormData) {
  "use server";
  const email = String(form.get("email")).trim().toLowerCase();
  const [user] = await db.select().from(users).where(eq(users.email, email));
  if (!user || !(await bcrypt.compare(String(form.get("password")), user.passwordHash)))
    redirect("/login?gagal=1");
  await createSession(user.id);
  redirect("/dashboard/rekap");
}

export default async function Login({ searchParams }: { searchParams: Promise<{ gagal?: string }> }) {
  const { gagal } = await searchParams;
  return (
    <main className={s.page}>
      <div className={s.glow} aria-hidden="true" />
      <div className={s.shell}>
        <section className={s.hero}>
          <Image src="/logo-ldk.png" alt="Logo LDK" width={600} height={380} priority className={s.logo} />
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