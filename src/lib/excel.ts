import ExcelJS from "exceljs";
import { recap } from "./core";

export async function buildExcel() {
  const wb = new ExcelJS.Workbook();
  for (const cat of ["pengurus", "anggota"] as const) {
    const { sessions, rows } = await recap(cat);
    const title = cat === "pengurus" ? "Pengurus" : "Anggota";
    const ws = wb.addWorksheet(`Absensi ${title}`);
    const lead = cat === "pengurus" ? ["No", "Nama", "NIM", "Jabatan"] : ["No", "Nama"];
    ws.addRow(["ABSENSI LDK USWATUN HASANAH"]);
    ws.addRow([`DAFTAR HADIR ${title.toUpperCase()}`]);
    ws.addRow(["Keterangan: H = Hadir, I = Izin, S = Sakit, A = Alfa"]);
    ws.addRow([]);
    ws.addRow([...lead, ...sessions.map((_, i) => i + 1), "H", "I", "S", "A", "% Hadir"]);
    ws.addRow([...lead.map(() => ""), ...sessions.map((x) => `${x.eventDate.split("-").reverse().join("/")} ${x.title}`)]);
    const col = (n: number) => ws.getColumn(n).letter;
    const first = lead.length + 1, last = lead.length + sessions.length;
    rows.forEach((p, i) => {
      const n = 7 + i;
      const count = (c: string) => p.marks.filter((m) => m === c).length;
      const total = p.marks.filter(Boolean).length;
      const range = `${col(first)}${n}:${col(last)}${n}`;
      const row = ws.addRow([i + 1, p.name, ...(cat === "pengurus" ? [p.nim, p.position] : []), ...p.marks]);
      ["H", "I", "S", "A"].forEach((c, j) => {
        row.getCell(last + 1 + j).value = sessions.length ? { formula: `COUNTIF(${range},"${c}")`, result: count(c) } : 0;
      });
      const sum = `SUM(${col(last + 1)}${n}:${col(last + 4)}${n})`;
      row.getCell(last + 5).value = { formula: `IF(${sum}=0,0,${col(last + 1)}${n}/${sum})`, result: total ? count("H") / total : 0 };
      row.getCell(last + 5).numFmt = "0%";
    });
    const foot = ws.addRow(["Jumlah Hadir per Pertemuan"]);
    sessions.forEach((_, i) => {
      const c = col(first + i);
      foot.getCell(first + i).value = rows.length
        ? { formula: `COUNTIF(${c}7:${c}${6 + rows.length},"H")`, result: rows.filter((p) => p.marks[i] === "H").length } : 0;
    });
    ws.addRow([]);
    ws.addRow(["Ttd. Sekretaris", "", "", "Ttd. Ketua"]);
    ws.columns.forEach((c, i) => { c.width = i === 0 ? 5 : i === 1 ? 32 : 14; });
    ws.getRow(5).font = { bold: true };
    ws.getRow(6).alignment = { wrapText: true, vertical: "top" };
  }
  return wb.xlsx.writeBuffer();
}
