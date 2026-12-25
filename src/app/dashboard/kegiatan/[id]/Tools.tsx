"use client";
import { useEffect, useRef, useState } from "react";

export function ShareLink({ link, title }: { link: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      input.current?.select();
    }
  }
  return (
    <div className="card space-y-2">
      <label className="block">Link absensi<input ref={input} readOnly value={link} /></label>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={copy}>{copied ? "Tersalin ✓" : "Salin link"}</button>
        <a target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(`Absensi ${title}: ${link}`)}`}
          className="btn-ghost flex min-h-11 items-center justify-center rounded-xl text-center font-semibold">Bagikan ke WhatsApp</a>
      </div>
    </div>
  );
}

const filters = [["", "Semua"], ["H", "Hadir"], ["I", "Izin"], ["S", "Sakit"], ["A", "Alfa"], ["-", "Kosong"]];

export function RecordList({ children }: { children: React.ReactNode }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const list = useRef<HTMLUListElement>(null);
  const [shown, setShown] = useState<number | null>(null);
  useEffect(() => {
    let count = 0;
    for (const li of Array.from(list.current?.children ?? []) as HTMLElement[]) {
      li.hidden = !li.dataset.search!.includes(query.trim().toLowerCase()) || (!!status && li.dataset.status !== status);
      if (!li.hidden) count++;
    }
    setShown(count);
  });
  return (
    <div className="space-y-2">
      <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari nama, NIM, atau kode" aria-label="Cari peserta" />
      <div className="flex gap-2 overflow-x-auto pb-1">
        {filters.map(([value, label]) => (
          <button key={label} type="button" onClick={() => setStatus(value)} aria-pressed={status === value}
            className={`shrink-0 !rounded-full text-sm ${status === value ? "" : "!bg-white !text-emerald-800 ring-1 ring-emerald-900/15"}`}>{label}</button>
        ))}
      </div>
      {shown === 0 && <p className="card text-sm text-gray-500">Tidak ada peserta yang cocok.</p>}
      <ul ref={list} className="grid items-start gap-2 md:grid-cols-2 lg:grid-cols-3">{children}</ul>
    </div>
  );
}