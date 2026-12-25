import ExcelJS from "exceljs";
import { recap } from "./core";

const solid = (argb: string): ExcelJS.Fill => ({ type: "pattern", pattern: "solid", fgColor: { argb } });
const side: Partial<ExcelJS.Border> = { style: "thin", color: { argb: "FF999999" } };
const border = { top: side, left: side, bottom: side, right: side };
const center: Partial<ExcelJS.Alignment> = { horizontal: "center", vertical: "middle" };
const font = (size = 10, more: Partial<ExcelJS.Font> = {}) => ({ name: "Arial", size, ...more });
const HEAD = "FF1F5C3F", SOFT = "FFD9EAD3", ZEBRA = "FFF5F9F3";
// warna otomatis saat sel diisi H/I/S/A di Excel
const statusColors = [["H", "FFC6EFCE"], ["I", "FFFFEB9C"], ["S", "FFBDD7EE"], ["A", "FFFFC7CE"]];
const SLOTS = 15; // Excel asli menyediakan 15 kolom pertemuan

// Urutan jabatan pengurus, sama seperti halaman Peserta
const order = [/pembina/, /^ketua/, /^wakil/, /sekretaris\s*1/, /sekretaris\s*2/, /sekretaris\s*3/,
  /bendahara\s*1/, /bendahara\s*2/, /bendahara\s*3/, /tarbiyah/, /kaderisasi/, /humas/, /media/];
const rank = (position: string | null) => {
  const i = order.findIndex((x) => x.test((position ?? "").trim().toLowerCase()));
  return i === -1 ? order.length : i;
};

export async function buildExcel() {
  const wb = new ExcelJS.Workbook();
  for (const cat of ["pengurus", "anggota"] as const) {
    const data = await recap(cat);
    const sessions = data.sessions;
    const isP = cat === "pengurus";
    const rows = isP ? [...data.rows].sort((a, b) => rank(a.position) - rank(b.position)) : data.rows;
    const title = isP ? "Pengurus" : "Anggota";
    const lead = isP ? ["No", "Nama", "NIM", "Jabatan"] : ["No", "Nama"];
    const slots = Math.max(SLOTS, sessions.length);
    const first = lead.length + 1, last = lead.length + slots, end = last + 5;
    const bottom = 6 + Math.max(rows.length, 1);
    const ws = wb.addWorksheet(`Absensi ${title}`, {
      views: [{ state: "frozen", xSplit: lead.length, ySplit: 6 }],
      pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: "5:6" },
    });
    const col = (n: number) => ws.getColumn(n).letter;
    const widths = [5, 34, ...(isP ? [12, 17] : []), ...Array(slots).fill(5.54), 5, 5, 5, 5, 9];
    widths.forEach((w, i) => { ws.getColumn(i + 1).width = w; });

    [["ABSENSI LDK USWATUN HASANAH", 16], [`DAFTAR HADIR ${title.toUpperCase()}`, 12]].forEach(([text, size], i) => {
      ws.mergeCells(i + 1, 1, i + 1, end);
      const c = ws.getCell(i + 1, 1);
      c.value = text; c.font = font(size as number, { bold: true }); c.alignment = { horizontal: "center" };
    });
    ws.getRow(1).height = 20;
    ws.getRow(2).height = 15.5;
    if (!isP) {
      ws.getCell("A3").value = "Keterangan: H = Hadir, I = Izin, S = Sakit, A = Alfa (pilih dari dropdown).";
      ws.getCell("A3").font = font(9, { italic: true });
    }

    const style = (row: number, c: number, more: Partial<ExcelJS.Style>) => {
      Object.assign(ws.getCell(row, c), { style: { border, font: font(), alignment: center, ...more } });
    };
    const header = { fill: solid(HEAD), font: font(10, { bold: true, color: { argb: "FFFFFFFF" } }), alignment: { ...center, wrapText: true } };

    ws.getRow(5).height = 15;
    ws.getRow(6).height = sessions.length ? 120 : 42; // cukup tinggi agar judul tegak terbaca
    const labels = [...lead, ...Array.from({ length: slots }, (_, i) => i + 1), "H", "I", "S", "A", "% Hadir"];
    labels.forEach((label, i) => {
      const c = i + 1, isSlot = c >= first && c <= last;
      style(5, c, header);
      ws.getCell(5, c).value = label;
      if (!isSlot) { style(6, c, header); ws.mergeCells(5, c, 6, c); return; }
      const q = sessions[c - first];
      style(6, c, { fill: solid(SOFT), font: font(9, { color: { argb: "FF0000FF" } }), alignment: { ...center, textRotation: 90, wrapText: true } });
      if (q) ws.getCell(6, c).value = `${q.eventDate.split("-").reverse().join("/")} ${q.title}`;
    });

    for (let i = 0; i < rows.length; i++) {
      const p = rows[i], n = 7 + i;
      const values = [i + 1, p.name, ...(isP ? [p.nim, p.position] : []), ...Array.from({ length: slots }, (_, j) => p.marks[j] ?? null)];
      const fill = i % 2 ? { fill: solid(ZEBRA) } : {};
      for (let c = 1; c <= end; c++)
        style(n, c, { ...fill, alignment: c === 2 || (c === 4 && isP) ? { horizontal: "left", vertical: "middle" } : center });
      values.forEach((v, j) => { ws.getCell(n, j + 1).value = v; });
      const range = `${col(first)}${n}:${col(last)}${n}`;
      const count = (s: string) => p.marks.filter((m) => m === s).length;
      statusColors.forEach(([s], j) => {
        ws.getCell(n, last + 1 + j).value = { formula: `COUNTIF(${range},"${s}")`, result: count(s) };
      });
      const sum = `SUM(${col(last + 1)}${n}:${col(last + 4)}${n})`;
      const total = p.marks.filter(Boolean).length;
      const pct = ws.getCell(n, end);
      pct.value = { formula: `IF(${sum}=0,0,${col(last + 1)}${n}/${sum})`, result: total ? count("H") / total : 0 };
      pct.numFmt = "0%";
    }

    ws.addConditionalFormatting({
      ref: `${col(first)}7:${col(last)}${bottom}`,
      rules: statusColors.map(([s, argb], i) => ({
        type: "cellIs", operator: "equal", formulae: [`"${s}"`], priority: i + 1,
        style: { fill: { type: "pattern", pattern: "solid", bgColor: { argb } } },
      })),
    });
    for (let n = 7; n <= bottom; n++)
      for (let c = first; c <= last; c++)
        ws.getCell(n, c).dataValidation = { type: "list", allowBlank: true, formulae: ['"H,I,S,A"'] };

    const foot = bottom + 1;
    for (let c = 1; c <= end; c++) style(foot, c, { fill: solid(SOFT), font: font(10, { bold: true }) });
    ws.mergeCells(foot, 1, foot, 2);
    ws.getCell(foot, 1).value = "Jumlah Hadir per Pertemuan";
    ws.getCell(foot, 1).alignment = { horizontal: "left", vertical: "middle" };
    for (let i = 0; i < slots; i++) {
      const c = col(first + i);
      ws.getCell(foot, first + i).value = { formula: `COUNTIF(${c}7:${c}${bottom},"H")`, result: rows.filter((p) => p.marks[i] === "H").length };
    }

    if (!isP) {
      const sign = foot + 3;
      ws.getCell(sign, 1).value = "Ttd. Sekretaris";
      ws.getCell(sign, end - 6).value = "Ttd. Ketua";
      ws.getCell(sign, 1).font = ws.getCell(sign, end - 6).font = font();
    }
  }
  return wb.xlsx.writeBuffer();
}