import { NextRequest } from "next/server";
import { eq, inArray } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { requireAuth, HttpError } from "@/lib/auth/require";
import { hashPassword } from "@/lib/auth/password";
import { assertCanCreateRole, subtreeIds, canAccessUser } from "@/lib/permissions/hierarchy";
import { CreateAccountSchema } from "@/lib/validators/schemas";
import { audit } from "@/lib/audit/log";
import { errorResponse, json } from "@/lib/api/errors";

export const dynamic = "force-dynamic";

/** List accounts within the caller's subtree. */
export async function GET(req: NextRequest) {
  try {
    const me = await requireAuth();
    const ids = await subtreeIds(me.id);

    const roleFilter = req.nextUrl.searchParams.get("role");
    const statusFilter = req.nextUrl.searchParams.get("status");

    const rows = await db
      .select({
        id: schema.users.id,
        fullName: schema.users.fullName,
        email: schema.users.email,
        role: schema.users.role,
        status: schema.users.status,
        parentId: schema.users.parentId,
        createdAt: schema.users.createdAt,
      })
      .from(schema.users)
      .where(inArray(schema.users.id, ids));

    const filtered = rows.filter(
      (r) =>
        (!roleFilter || r.role === roleFilter) &&
        (!statusFilter || r.status === statusFilter)
    );

    return json({ accounts: filtered });
  } catch (e) {
    return errorResponse(e);
  }
}

/** Create a new account (hierarchy + matrix enforced). */
export async function POST(req: NextRequest) {
  try {
    const me = await requireAuth();
    const body = CreateAccountSchema.parse(await req.json());

    // 1. Role matrix
    assertCanCreateRole(me.role, body.role);

    // 2. Parent must be within caller's subtree
    if (!(await canAccessUser(me.id, body.parentId))) {
      await audit({
        actorId: me.id,
        action: "account.create.denied",
        context: { reason: "parent_outside_subtree", parentId: body.parentId },
        status: "failure",
      });
      throw new HttpError(403, "Parent outside your hierarchy");
    }

    // 3. Parent's role must also permit creating the target role
    const [parent] = await db
      .select({ role: schema.users.role, status: schema.users.status })
      .from(schema.users)
      .where(eq(schema.users.id, body.parentId))
      .limit(1);
    if (!parent) throw new HttpError(404, "Parent not found");
    if (parent.status !== "active") throw new HttpError(403, "Parent account not active");
    assertCanCreateRole(parent.role, body.role);

    // 4. Unique email/username (DB enforces too, this gives friendly error)
    const dupe = await db
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(eq(schema.users.email, body.email.toLowerCase()))
      .limit(1);
    if (dupe.length) throw new HttpError(409, "Email already in use");

    // 5. Insert
    const hash = await hashPassword(body.password);
    const [created] = await db
      .insert(schema.users)
      .values({
        fullName: body.fullName,
        username: body.username.toLowerCase(),
        email: body.email.toLowerCase(),
        passwordHash: hash,
        role: body.role,
        status: "active",
        parentId: body.parentId,
        createdById: me.id,
        whatsapp: body.whatsapp ?? null,
        company: body.company ?? null,
        notes: body.notes ?? null,
      })
      .returning({
        id: schema.users.id,
        email: schema.users.email,
        role: schema.users.role,
      });

    await audit({
      actorId: me.id,
      action: "account.create",
      targetType: "user",
      targetId: created.id,
      context: { role: created.role, parentId: body.parentId },
    });

    await db.insert(schema.notifications).values({
      userId: body.parentId,
      type: "account_created",
      title: `New ${created.role} added`,
      body: `${created.email} was added under your hierarchy.`,
      link: `/dashboard`,
    });

    return json({ ok: true, user: created }, 201);
  } catch (e) {
    return errorResponse(e);
  }
}