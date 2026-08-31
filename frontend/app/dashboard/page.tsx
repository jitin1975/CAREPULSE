import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Sparkles } from "lucide-react";
import Logo from "@/components/ui/Logo";
import Card from "@/components/ui/Card";
import LogoutButton from "@/components/LogoutButton";
import type { CurrentUser } from "@/lib/types";

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const res = await fetch(`${process.env.BACKEND_URL}/api/auth/me`, {
    headers: { cookie: cookieStore.toString() },
    cache: "no-store",
  });

  if (!res.ok) redirect("/login");

  const user: CurrentUser = await res.json();

  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-slate-100">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Logo />
          <LogoutButton />
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-20">
        <div className="text-center">
          <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1 text-xs font-medium text-slate-600">
            Workspace
          </span>
          <h1 className="mt-5 text-3xl font-semibold tracking-tight text-slate-900">
            Welcome, {user.name}
          </h1>
          <p className="mt-2 text-base text-slate-500">
            Your CarePulse Twin workspace is ready.
          </p>
        </div>

        <Card className="mt-12 flex flex-col items-center gap-3 border-dashed p-10 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-50 to-teal-50 text-blue-600">
            <Sparkles className="h-5 w-5" />
          </div>
          <p className="text-sm font-medium text-slate-700">
            Patient monitoring and AI capabilities are coming soon.
          </p>
        </Card>
      </main>
    </div>
  );
}
