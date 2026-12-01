import { cookies } from "next/headers";
import { signToken, verifyToken, TokenPayload } from "./jwt";

export const COOKIE = "tasksio_session";

export async function setSessionCookie(p: TokenPayload) {
  const token = await signToken(p);
  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: Number(process.env.JWT_EXPIRES_HOURS ?? 12) * 3600,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.set(COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
}

export async function getSession(): Promise<TokenPayload | null> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token) return null;
  return verifyToken(token);
}
