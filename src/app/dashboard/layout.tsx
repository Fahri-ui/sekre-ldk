import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Nav from "./Nav";
import { Icon } from "./ui";

async function logout() {
  "use server";
  (await cookies()).delete("session");
  redirect("/login");
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <aside className="flex items-center justify-between gap-6 bg-gradient-to-b from-emerald-800 to-emerald-950 px-4 py-2 text-white md:fixed md:inset-y-0 md:left-0 md:w-60 md:flex-col md:items-stretch md:justify-start md:py-6">
        <div className="border-gold/40 md:border-b md:pb-4">
          <p className="font-bold leading-tight">LDK Uswatun Hasanah</p>
          <p className="text-xs text-gold">Sistem Absensi</p>
        </div>
        <Nav />
        <form action={logout} className="md:mt-auto">
          <button title="Keluar" className="flex w-full items-center justify-center gap-2 !bg-white/10"><Icon name="logout" /><span className="sr-only md:not-sr-only">Keluar</span></button>
        </form>
      </aside>
      <div className="pb-24 md:pb-8 md:pl-60">{children}</div>
    </>
  );
}