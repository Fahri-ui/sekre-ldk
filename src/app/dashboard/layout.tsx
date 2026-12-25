import { cookies } from "next/headers";
import Image from "next/image";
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
            <aside className="sticky top-0 z-30 flex items-center justify-between gap-6 bg-gradient-to-b from-emerald-800 to-emerald-950 px-4 pb-2 pt-[calc(0.5rem+env(safe-area-inset-top))] text-white shadow-md md:fixed md:bottom-0 md:left-0 md:w-60 md:flex-col md:items-stretch md:justify-start md:py-6 md:shadow-none">
        <div className="flex min-w-0 items-center gap-3 border-gold/40 md:border-b md:pb-4">
          <Image src="/logo-ldk.png" alt="Logo LDK" width={600} height={380} priority className="h-10 w-auto shrink-0 rounded-lg bg-[#feffef] p-0.5 md:hidden" />
          <div className="min-w-0">
            <p className="font-bold leading-tight">LDK Uswatun Hasanah</p>
            <p className="text-xs text-gold">Sistem Absensi</p>
          </div>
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