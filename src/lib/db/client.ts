import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

type Database = PostgresJsDatabase<typeof schema>;

declare global {
  var __tasksio_pg: ReturnType<typeof postgres> | undefined;
  var __tasksio_db: Database | undefined;
}

/**
 * Lazily create the Postgres client + Drizzle instance.
 *
 * Creating it eagerly at module load breaks `next build` on machines/Vercel
 * builds where DATABASE_URL is not present during the build step (Next imports
 * route modules while collecting page data). Initialising on first query keeps
 * the build environment-independent while still failing fast at runtime.
 */
function init(): Database {
  if (global.__tasksio_db) return global.__tasksio_db;

  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Add it to .env.local (dev) or your hosting provider's environment variables."
    );
  }

  // Reuse the connection across hot reloads in dev; Vercel uses a fresh
  // instance per lambda invocation.
  const client =
    global.__tasksio_pg ??
    postgres(url, { max: 1, idle_timeout: 20, prepare: false });

  if (process.env.NODE_ENV !== "production") global.__tasksio_pg = client;

  const instance = drizzle(client, { schema });
  if (process.env.NODE_ENV !== "production") global.__tasksio_db = instance;
  return instance;
}

/**
 * Proxy so `db.select(...)`, `db.insert(...)`, etc. keep the exact Drizzle
 * types while the real client is created on first property access.
 */
export const db: Database = new Proxy({} as Database, {
  get(_target, prop, receiver) {
    const instance = init() as unknown as Record<PropertyKey, unknown>;
    const value = Reflect.get(instance, prop, receiver);
    return typeof value === "function" ? value.bind(instance) : value;
  },
  has(_target, prop) {
    return prop in (init() as unknown as object);
  },
});
