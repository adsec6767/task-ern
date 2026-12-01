import { clearSessionCookie } from "@/lib/auth/session";
import { json } from "@/lib/api/errors";

export const dynamic = "force-dynamic";

export async function POST() {
  await clearSessionCookie();
  return json({ ok: true });
}