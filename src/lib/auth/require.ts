import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { getSession } from "./session";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = "HttpError";
  }
}

export type Role = "owner" | "admin" | "employee" | "publisher" | "affiliate" | "user";

export type CurrentUser = {
  id: string;
  role: Role;
  status: "active" | "suspended" | "archived";
  parentId: string | null;
};

/**
 * Server-side auth gate. Revalidates DB + sessionVersion on EVERY call.
 * Throws HttpError(401) if invalid.
 */
export async function requireAuth(): Promise<CurrentUser> {
  const session = await getSession();
  if (!session) throw new HttpError(401, "Not authenticated");

  const [u] = await db
    .select({
      id: schema.users.id,
      role: schema.users.role,
      status: schema.users.status,
      parentId: schema.users.parentId,
      sessionVersion: schema.users.sessionVersion,
    })
    .from(schema.users)
    .where(eq(schema.users.id, session.sub))
    .limit(1);

  if (!u) throw new HttpError(401, "Account not found");
  if (u.status !== "active") throw new HttpError(403, "Account suspended");
  if (u.sessionVersion !== session.ver) throw new HttpError(401, "Session expired");

  return { id: u.id, role: u.role, status: u.status, parentId: u.parentId };
}