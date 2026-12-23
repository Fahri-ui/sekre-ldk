import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const key = () => {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("AUTH_SECRET minimal 32 karakter");
  return new TextEncoder().encode(s);
};

export async function createSession(userId: string) {
  const token = await new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: "HS256" }).setExpirationTime("8h").sign(key());
  (await cookies()).set("session", token, {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: 8 * 3600,
    secure: process.env.NODE_ENV === "production",
  });
}

// Wajib dipanggil di setiap halaman dashboard DAN setiap server action
export async function requireUser() {
  const token = (await cookies()).get("session")?.value;
  const secret = key();
  const sub = token
    ? await jwtVerify(token, secret).then((r) => r.payload.sub, () => undefined)
    : undefined;
  if (!sub) redirect("/login");
  return sub;
}
