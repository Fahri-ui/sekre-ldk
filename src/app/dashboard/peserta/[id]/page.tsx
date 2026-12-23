import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { participants } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { saveParticipant } from "@/lib/participants";
import { Fields } from "../fields";

export default async function Page({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }>;
}) {
  await requireUser();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [p] = await db.select().from(participants).where(eq(participants.id, id));
  if (!p) notFound();
  return (
    <main className="dashboard-main">
      <h1 className="text-2xl font-bold">Ubah peserta</h1>
      <form action={saveParticipant.bind(null, p.id)} className="surface-card space-y-3">
        <Fields p={p} error={(await searchParams).error} />
        <button>Simpan perubahan</button>
      </form>
      <Link className="underline" href="/dashboard/peserta">Batal</Link>
    </main>
  );
}
