import type { participants } from "@/db/schema";

const errors: Record<string, string> = {
  data: "Nama wajib diisi dan isian tidak boleh terlalu panjang.",
  nim: "Pengurus wajib memiliki NIM.",
  jabatan: "Untuk memberi jabatan, pilih kategori Pengurus. Untuk anggota, kosongkan jabatan.",
  duplikat: "NIM atau kode sudah dipakai peserta lain. Periksa NIM-nya.",
};

export function Fields({ p, error }: { p?: typeof participants.$inferSelect; error?: string }) {
  return (
    <>
      {error && <p role="alert" className="text-red-700">{errors[error]}</p>}
      <label className="block">Nama<input name="name" required maxLength={150} defaultValue={p?.name} /></label>
      <label className="block">Kategori
        <select name="category" defaultValue={p?.category ?? "pengurus"}>
          <option value="pengurus">Pengurus</option>
          <option value="anggota">Anggota</option>
        </select>
      </label>
      <label className="block">NIM (wajib untuk pengurus)<input name="nim" maxLength={20} defaultValue={p?.nim ?? ""} /></label>
      <label className="block">Jabatan (khusus pengurus)<input name="position" maxLength={100} defaultValue={p?.position ?? ""} /></label>
    </>
  );
}