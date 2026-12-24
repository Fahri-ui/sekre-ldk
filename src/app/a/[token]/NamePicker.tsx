"use client";
import { useState } from "react";

export default function NamePicker({ names }: { names: string[] }) {
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const found = names.filter((n) => n.toLowerCase().includes(value.trim().toLowerCase()));

  return (
    <div>
      <label className="block">Nama lengkap
        <input
          name="name" value={value} required autoComplete="off" placeholder="Sentuh lalu cari nama Anda"
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onChange={(e) => { setValue(e.target.value); setOpen(true); }}
        />
      </label>
      {open && (
        <ul className="mt-1 max-h-56 overflow-y-auto overscroll-contain rounded-xl border border-emerald-900/15 bg-white">
          {found.map((n, i) => (
            <li key={i}>
              <button type="button" onClick={() => { setValue(n); setOpen(false); }}
                className="w-full !rounded-none !bg-white text-left !font-normal !text-gray-900 hover:!bg-emerald-50">
                {n}
              </button>
            </li>
          ))}
          {!found.length && <li className="p-3 text-sm text-gray-500">{names.length ? "Nama tidak ditemukan." : "Kegiatan ini belum punya peserta."}</li>}
        </ul>
      )}  
    </div>
  );
}