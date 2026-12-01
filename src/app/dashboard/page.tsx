import { redirect } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { requireAuth } from "@/lib/auth/require";
import LogoutButton from "./logout-button";

export const dynamic = "force-dynamic";

const ROLE_LABEL: Record<string, string> = {
  owner: "Owner",
  admin: "Admin",
  employee: "Employee",
  publisher: "Publisher",
  affiliate: "Affiliate",
  user: "User",
};

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export default async function DashboardPage() {
  let me;
  try {
    me = await requireAuth();
  } catch {
    redirect("/login?from=/dashboard");
  }

  const [profile] = await db
    .select({
      fullName: schema.users.fullName,
      email: schema.users.email,
      username: schema.users.username,
      role: schema.users.role,
      createdAt: schema.users.createdAt,
    })
    .from(schema.users)
    .where(eq(schema.users.id, me.id))
    .limit(1);

  if (!profile) redirect("/login?from=/dashboard");

  const team = await db
    .select({
      id: schema.users.id,
      fullName: schema.users.fullName,
      email: schema.users.email,
      role: schema.users.role,
      status: schema.users.status,
      createdAt: schema.users.createdAt,
    })
    .from(schema.users)
    .where(eq(schema.users.parentId, me.id))
    .orderBy(asc(schema.users.createdAt))
    .limit(100);

  return (
    <div className="min-h-screen bg-bg">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0071e3] to-[#00c7ff] text-sm font-bold text-white shadow">
              T
            </div>
            <div>
              <p className="text-sm font-bold leading-tight">TASKSIO</p>
              <p className="text-xs text-text-secondary">Affiliate Management Platform</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold leading-tight">{profile.fullName}</p>
              <p className="text-xs text-text-secondary">{ROLE_LABEL[profile.role] ?? profile.role}</p>
            </div>
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-5 px-5 py-8">
        <section className="card">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eef4ff] text-lg font-bold text-primary">
              {initials(profile.fullName)}
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-xl font-bold">Welcome back, {profile.fullName.split(" ")[0]}</h1>
              <p className="truncate text-sm text-text-secondary">
                {profile.email} · @{profile.username}
              </p>
            </div>
            <span className="rounded-full bg-[#eef4ff] px-3 py-1 text-xs font-semibold text-primary">
              {ROLE_LABEL[profile.role] ?? profile.role}
            </span>
          </div>
        </section>

        <section className="grid gap-5 sm:grid-cols-2">
          <div className="card">
            <p className="text-xs font-medium uppercase tracking-wide text-text-tertiary">Direct team</p>
            <p className="mt-2 text-3xl font-bold">{team.length}</p>
            <p className="mt-1 text-sm text-text-secondary">
              Accounts directly under you in the hierarchy.
            </p>
          </div>
          <div className="card">
            <p className="text-xs font-medium uppercase tracking-wide text-text-tertiary">Member since</p>
            <p className="mt-2 text-3xl font-bold">
              {new Date(profile.createdAt).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </p>
            <p className="mt-1 text-sm text-text-secondary">Your TASKSIO account creation date.</p>
          </div>
        </section>

        <section className="card">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold">Your team</h2>
            <span className="text-xs text-text-secondary">{team.length} shown</span>
          </div>

          {team.length === 0 ? (
            <p className="rounded-xl bg-[#fafafa] px-4 py-8 text-center text-sm text-text-secondary">
              No accounts under you yet.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {team.map((member) => (
                <li key={member.id} className="flex items-center gap-3 py-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f2f2f7] text-xs font-bold text-text-secondary">
                    {initials(member.fullName)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{member.fullName}</p>
                    <p className="truncate text-xs text-text-secondary">{member.email}</p>
                  </div>
                  <span className="hidden rounded-full bg-[#f2f2f7] px-2.5 py-1 text-xs font-medium text-text-secondary sm:inline">
                    {ROLE_LABEL[member.role] ?? member.role}
                  </span>
                  <span
                    className={
                      member.status === "active"
                        ? "rounded-full bg-[#e9f9ef] px-2.5 py-1 text-xs font-medium text-success"
                        : "rounded-full bg-[#fff2f0] px-2.5 py-1 text-xs font-medium text-danger"
                    }
                  >
                    {member.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
