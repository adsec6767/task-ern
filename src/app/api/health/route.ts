import { sql } from "drizzle-orm";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Liveness/readiness probe for hosting platforms. Always public. */
export async function GET() {
  let dbOk = false;
  try {
    await db.execute(sql`select 1`);
    dbOk = true;
  } catch (e) {
    console.error("[health] database check failed", e);
  }

  return Response.json(
    {
      ok: true,
      db: dbOk,
      uptime: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}
