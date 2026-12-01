import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { requireAuth, HttpError } from "@/lib/auth/require";
import { canAccessUser } from "@/lib/permissions/hierarchy";
import { ROLE_RANK } from "@/lib/permissions/roles";
import { UpdateAccountSchema } from "@/lib/validators/schemas";
import { audit } from "@/lib/audit/log";
import { errorResponse, json } from "@/lib/api/errors";

export const dynamic = "force-dynamic";

async function loadTarget(me: { id: string; role: string }, id: string) {
  if (!(await canAccessUser(me.id, id))) {
    throw new HttpError(403, "Not authorized");
  }
  const [target] = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.id, id))
    .limit(1);
  if (!target) throw new HttpError(404, "Not found");

  // Owner can only be modified by self (never by other users)
  if (target.role === "owner" && target.id !== me.id) {
    throw new HttpError(403, "Owner is protected");
  }
  // Cannot modify accounts at or above your rank
  if (ROLE_RANK[target.role] >= ROLE_RANK[me.role] && target.id !== me.id) {
    throw new HttpError(403, "Cannot modify account at or above your level");
  }
  return target;
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const me = await requireAuth();
    const { id } = await params;
    const t = await loadTarget(me, id);
    return json({
      account: {
        id: t.id,
        fullName: t.fullName,
        email: t.email,
        username: t.username,
        role: t.role,
        status: t.status,
        parentId: t.parentId,
        whatsapp: t.whatsapp,
        company: t.company,
        notes: t.notes,
        createdAt: t.createdAt,
      },
    });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const me = await requireAuth();
    const body = UpdateAccountSchema.parse(await req.json());
    const { id } = await params;
    const target = await loadTarget(me, id);

    const patch: Record<string, unknown> = { updatedAt: new Date() };
    if (body.fullName !== undefined) patch.fullName = body.fullName;
    if (body.whatsapp !== undefined) patch.whatsapp = body.whatsapp;
    if (body.notes !== undefined) patch.notes = body.notes;
    if (body.status !== undefined) {
      if (target.role === "owner" && body.status !== "active") {
        throw new HttpError(403, "Cannot suspend Owner");
      }
      patch.status = body.status;
      // Only bump session version when the status actually changes, so a
      // no-op update does not sign the user out.
      if (body.status !== target.status) {
        patch.sessionVersion = target.sessionVersion + 1;
      }
    }

    await db.update(schema.users).set(patch).where(eq(schema.users.id, target.id));

    await audit({
      actorId: me.id,
      action: body.status ? "account.status_change" : "account.update",
      targetType: "user",
      targetId: target.id,
      context: body,
    });

    return json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}