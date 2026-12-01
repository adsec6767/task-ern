import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import LoginForm from "./login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect("/dashboard");

  return (
    <div className="min-h-screen flex items-center justify-center p-5 bg-gradient-to-br from-[#f5f5f7] to-[#e8e8ed]">
      <div className="w-full max-w-[420px] bg-white rounded-3xl p-10 shadow-lg">
        <div className="w-16 h-16 rounded-2xl mx-auto mb-5 bg-gradient-to-br from-[#0071e3] to-[#00c7ff] flex items-center justify-center text-white font-bold text-2xl shadow-lg">
          T
        </div>
        <h1 className="text-2xl font-bold text-center mb-1">TASKSIO</h1>
        <p className="text-sm text-text-secondary text-center mb-7">
          Affiliate Management Platform
        </p>
        <Suspense fallback={<div className="h-[220px]" aria-hidden />}>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
