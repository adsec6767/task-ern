import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { HttpError } from "@/lib/auth/require";

export function errorResponse(e: unknown): NextResponse {
  // Re-throw Next.js internal control-flow errors (dynamic rendering, redirects,
  // not-found) so the framework can handle them instead of turning them into 500s.
  if (
    e &&
    typeof e === "object" &&
    "digest" in e &&
    typeof (e as { digest?: unknown }).digest === "string" &&
    /^(DYNAMIC_SERVER_USAGE|NEXT_REDIRECT|NEXT_NOT_FOUND)$/.test(
      (e as { digest: string }).digest.split(";")[0]
    )
  ) {
    throw e;
  }

  if (e instanceof HttpError) {
    return NextResponse.json({ error: e.message }, { status: e.status });
  }
  if (e instanceof ZodError) {
    return NextResponse.json(
      { error: "Invalid input", details: e.flatten() },
      { status: 422 }
    );
  }
  console.error("[api_error]", e);
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}

export function json<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(data, { status });
}