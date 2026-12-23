"use client";
import { useState } from "react";
import { useFormStatus } from "react-dom";

const options = [["H", "Hadir", "✅"], ["I", "Izin", "📝"], ["S", "Sakit", "🤒"], ["A", "Alfa", "✖️"]];

export default function AttendanceFields({ names }: { names: string[] }) {
  const [status, setStatus] = useState("");
  const { pending } = useFormStatus();
  return (
    <>
      <label className="block">Nama lengkap
        <input name="name" list="names" required autoComplete="name" placeholder="Ketik lalu pilih nama Anda" />
      </label>
      <datalist id="names">{names.map((n) => <option key={n} value={n} />)}</datalist>
      <fieldset>
        <legend className="mb-1 text-sm font-medium text-gray-700">Status kehadiran</legend>
        <div className="grid grid-cols-2 gap-2">
          {options.map(([value, label, icon]) => (
            <label key={value} className="relative flex cursor-pointer flex-col items-center rounded-2xl border-2 border-emerald-900/10 p-3 transition active:scale-95 has-[:checked]:border-emerald-600 has-[:checked]:bg-emerald-50 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-gold">
              <input type="radio" name="status" value={value} required onChange={() => setStatus(value)} className="absolute opacity-0" />
              <span aria-hidden="true" className="text-2xl">{icon}</span>{label}
            </label>
          ))}
        </div>
      </fieldset>
      {status === "I" && <label className="block">Alasan izin<input name="reason" required maxLength={500} /></label>}
      <button disabled={pending} className="min-h-13 w-full disabled:opacity-70">{pending ? "Mengirim…" : "Kirim absensi"}</button>
    </>
  );
}