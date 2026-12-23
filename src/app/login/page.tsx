import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession } from "@/lib/auth";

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
    <main className="auth-page">
      <section className="auth-card">
        <span className="auth-kicker">Portal Sekretaris</span>
        <h1 className="text-2xl font-bold">Kesekretariatan</h1>
        <p className="auth-subtitle">Masuk untuk mengelola kegiatan dan data LDK.</p>
        <form action={login} className="space-y-3">
          <label className="block">Email<input name="email" type="email" required /></label>
          <label className="block">Password<input name="password" type="password" required /></label>
          {gagal && <p role="alert" className="text-red-700">Email atau password salah.</p>}
          <button className="w-full">Masuk</button>
        </form>
      </section>
    </main>
  );
}
