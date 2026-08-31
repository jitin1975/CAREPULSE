"use client";

import { useEffect, useState } from "react";
import { Building2, Users, Stethoscope, HeartPulse, UserCheck } from "lucide-react";
import Card from "@/components/ui/Card";
import OwnerOrganizations from "@/components/dashboard/OwnerOrganizations";
import OwnerPlatformUsers from "@/components/dashboard/OwnerPlatformUsers";
import type { PlatformOverview } from "@/lib/types";

const STATS: { key: keyof PlatformOverview; label: string; icon: typeof Building2 }[] = [
  { key: "totalOrganizations", label: "Total organizations", icon: Building2 },
  { key: "activeHospitals", label: "Active hospitals", icon: HeartPulse },
  { key: "independentDoctors", label: "Independent doctors", icon: Stethoscope },
  { key: "totalPatients", label: "Total patients", icon: Users },
  { key: "activeUsers", label: "Active users", icon: UserCheck },
];

interface OwnerDashboardProps {
  currentUserId: string;
}

export default function OwnerDashboard({ currentUserId }: OwnerDashboardProps) {
  const [overview, setOverview] = useState<PlatformOverview | null>(null);

  useEffect(() => {
    fetch("/api/platform/overview", { credentials: "include" })
      .then((res) => res.json())
      .then(setOverview);
  }, []);

  return (
    <div>
      <Card className="mt-12 p-8">
        <h2 className="text-sm font-semibold text-slate-900">Platform overview</h2>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {STATS.map((s) => (
            <div key={s.key} className="rounded-xl border border-slate-200 p-4">
              <s.icon className="h-4 w-4 text-blue-600" />
              <p className="mt-2 text-xl font-semibold text-slate-900">
                {overview ? overview[s.key] : "—"}
              </p>
              <p className="text-xs text-slate-500">{s.label}</p>
            </div>
          ))}
        </div>
      </Card>

      <OwnerOrganizations />
      <OwnerPlatformUsers currentUserId={currentUserId} />
    </div>
  );
}
