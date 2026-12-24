"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function Countdown({ end }: { end: number }) {
  const router = useRouter();
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const id = setInterval(() => {
      const value = Math.max(0, Math.floor((end - Date.now()) / 1000));
      setLeft(value);
      if (!value) { clearInterval(id); router.refresh(); }
    }, 1000);
    return () => clearInterval(id);
  }, [end, router]);

  const v = left ?? 0;
  const units = [["Hari", Math.floor(v / 86400)], ["Jam", Math.floor(v / 3600) % 24], ["Menit", Math.floor(v / 60) % 60], ["Detik", v % 60]] as const;
  return (
    <div className="mt-4 w-full max-w-xs">
      <p className="mb-1 text-xs text-emerald-100">Ditutup dalam</p>
      <div className="grid grid-cols-4 gap-2">
        {units.map(([label, n]) => (
          <div key={label} className="rounded-xl border border-gold/40 bg-white/10 py-2">
            <b className="block text-xl tabular-nums">{left === null ? "--" : String(n).padStart(2, "0")}</b>
            <span className="text-[10px] text-emerald-100">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}