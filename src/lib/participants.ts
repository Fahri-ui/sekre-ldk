"use server";
import { randomInt } from "node:crypto";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { participants } from "@/db/schema";
import { requireUser } from "./auth";

const input = z.object({
  name: z.string().trim().min(1).max(150),
  category: z.enum(["pengurus", "anggota"]),
  nim: z.string().trim().max(20),
  position: z.string().trim().max(100),
});

// Kode acak tanpa huruf/angka yang mirip, supaya sulit ditebak
const newCode = () =>
  "AG-" + Array.from({ length: 5 }, () => "23456789ABCDEFGHJKMNPQRSTUVWXYZ"[randomInt(31)]).join("");

const LIST = "/dashboard/peserta";

export async function saveParticipant(id: string | null, form: FormData) {
  await requireUser();
  const back = id ? `${LIST}/${id}` : LIST;
  const parsed = input.safeParse(Object.fromEntries(form));
  if (!parsed.success) redirect(`${back}?error=data`);
  const { name, nim, position } = parsed.data;
  let { category } = parsed.data;
  let code: string | null = null;
  if (id) {
    // kategori tidak bisa diubah setelah dibuat
    const [old] = await db.select().from(participants).where(eq(participants.id, id));
    if (!old) redirect(LIST);
    category = old.category;
    code = old.memberCode;
  }
  const pengurus = category === "pengurus";
  if (pengurus && !nim) redirect(`${back}?error=nim`);
  const data = {
    name, category,
    nim: pengurus ? nim : null,
    position: pengurus ? position || null : null,
    memberCode: pengurus ? null : code ?? newCode(),
  };
  try {
    if (id) await db.update(participants).set(data).where(eq(participants.id, id));
    else await db.insert(participants).values(data);
  } catch (e) {
    const err = e as { code?: string; cause?: { code?: string } };
    if ((err.cause?.code ?? err.code) === "23505") redirect(`${back}?error=duplikat`);
    throw e;
  }
  redirect(LIST);
}

export async function setActive(id: string, isActive: boolean) {
  await requireUser();
  await db.update(participants).set({ isActive }).where(eq(participants.id, id));
  redirect(LIST);
}
