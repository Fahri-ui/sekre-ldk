import { closeExpired } from "@/lib/core";
import { requireUser } from "@/lib/auth";
import { buildExcel } from "@/lib/excel";

export async function GET() {
  await requireUser();
  await closeExpired();
  return new Response(await buildExcel(), { headers: {
    "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "Content-Disposition": 'attachment; filename="Absensi_LDK_Uswatun_Hasanah.xlsx"',
  } });
}
