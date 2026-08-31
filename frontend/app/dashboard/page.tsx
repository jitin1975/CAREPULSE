import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Logo from "@/components/ui/Logo";
import LogoutButton from "@/components/auth/LogoutButton";
import ConsentPanel from "@/components/dashboard/ConsentPanel";
import VitalsPanel from "@/components/dashboard/VitalsPanel";
import OwnerDashboard from "@/components/dashboard/OwnerDashboard";
import HospitalAdminDashboard from "@/components/dashboard/HospitalAdminDashboard";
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

        {user.accountType === "patient" ? (
          <>
            <VitalsPanel patientId={user._id} />
            <ConsentPanel />
          </>
        ) : user.isPlatformOwner ? (
          <OwnerDashboard currentUserId={user._id} />
        ) : (
          <HospitalAdminDashboard />
        )}
      </main>
    </div>
  );
}
