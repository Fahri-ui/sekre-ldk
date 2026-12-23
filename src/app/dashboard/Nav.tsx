"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./ui";

const groups = [
  { title: "Utama", items: [
    { href: "/dashboard/rekap", label: "Dashboard", icon: "home" },
    { href: "/dashboard/kegiatan", label: "Kegiatan", icon: "calendar" },
  ] },
  { title: "Data", items: [
    { href: "/dashboard/peserta", label: "Peserta", icon: "users" },
    { href: "/dashboard/export", label: "Export", icon: "download" },
  ] },
] as const;

export default function Nav() {
  const path = usePathname();
  return (
    <nav aria-label="Menu utama" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-emerald-900/10 bg-white pb-[env(safe-area-inset-bottom)] md:static md:block md:space-y-5 md:border-0 md:bg-transparent md:pb-0">
      {groups.map((g) => (
        <div key={g.title} className="contents md:block">
          <p className="hidden px-3 pb-1 text-xs font-semibold uppercase text-emerald-300 md:block">{g.title}</p>
          {g.items.map((m) => {
            const active = path.startsWith(m.href);
            const cls = `flex flex-col items-center gap-1 py-2 text-xs font-semibold transition md:flex-row md:gap-3 md:rounded-xl md:px-3 md:py-2.5 md:text-sm ${active ? "text-emerald-800 md:bg-white/10 md:text-white" : "text-gray-500 md:text-white md:hover:bg-white/10"}`;
            const body = (<><span className={`rounded-full px-4 py-0.5 md:p-0 ${active ? "bg-emerald-100 md:bg-transparent" : ""}`}><Icon name={m.icon} /></span>{m.label}</>);
            // Export adalah unduhan file, jadi tetap <a> biasa
            return m.icon === "download"
              ? <a key={m.href} href={m.href} className={cls}>{body}</a>
              : <Link key={m.href} href={m.href} aria-current={active ? "page" : undefined} className={cls}>{body}</Link>;
          })}
        </div>
      ))}
    </nav>
  );
}