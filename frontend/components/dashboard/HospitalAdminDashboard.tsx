"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, Sparkles, Users, Stethoscope, UserCog, UserCheck } from "lucide-react";
import Card from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import OrgRolesManager from "@/components/dashboard/OrgRolesManager";
import OrgMembersManager from "@/components/dashboard/OrgMembersManager";
import OrgAccessRequestsManager from "@/components/dashboard/OrgAccessRequestsManager";
import { api } from "@/lib/api";
import type { MyAdministeredOrganization, HospitalOverview } from "@/lib/types";

const STATS: { key: keyof HospitalOverview; label: string; icon: typeof Users }[] = [
  { key: "totalPatients", label: "Total patients", icon: Users },
  { key: "totalDoctors", label: "Total doctors", icon: Stethoscope },
  { key: "totalStaff", label: "Total staff", icon: UserCog },
  { key: "activeUsers", label: "Active users", icon: UserCheck },
];

export default function HospitalAdminDashboard() {
  const [administered, setAdministered] = useState<MyAdministeredOrganization[] | null>(null);
  const [selectedId, setSelectedId] = useState<string>("");

  useEffect(() => {
    api("/api/organizations/mine").then((orgs: MyAdministeredOrganization[]) => {
      setAdministered(orgs);
      if (orgs.length > 0) setSelectedId(orgs[0].organization._id);
    });
  }, []);

  if (administered === null) {
    return <p className="mt-12 text-center text-sm text-slate-500">Loading your workspace...</p>;
  }

  if (administered.length === 0) {
    return (
      <Card className="mt-12 flex flex-col items-center gap-3 border-dashed p-10 text-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-50 to-teal-50 text-blue-600">
          <Sparkles className="h-5 w-5" />
        </div>
        <p className="text-sm font-medium text-slate-700">
          Patient monitoring and AI capabilities are coming soon.
        </p>
      </Card>
    );
  }

  return (
    <div>
      {administered.length > 1 && (
        <div className="mt-8 w-64">
          <Select
            id="administeredOrg"
            label="Managing"
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
          >
            {administered.map((a) => (
              <option key={a.organization._id} value={a.organization._id}>
                {a.organization.name}
              </option>
            ))}
          </Select>
        </div>
      )}

      {selectedId && <HospitalAdminSections organizationId={selectedId} />}
    </div>
  );
}

function HospitalAdminSections({ organizationId }: { organizationId: string }) {
  return (
    <div>
      <HospitalInfoCard organizationId={organizationId} />
      <HospitalOverviewCard organizationId={organizationId} />

      <Card className="mt-8 p-8">
        <h2 className="text-sm font-semibold text-slate-900">Users</h2>
        <p className="mt-1 text-sm text-slate-500">Add, reassign, or revoke access for people in your hospital.</p>
        <div className="mt-6">
          <OrgMembersManager organizationId={organizationId} />
        </div>
      </Card>

      <Card className="mt-8 p-8">
        <h2 className="text-sm font-semibold text-slate-900">Roles &amp; permissions</h2>
        <p className="mt-1 text-sm text-slate-500">Define the roles available in your hospital and what each can do.</p>
        <div className="mt-6">
          <OrgRolesManager organizationId={organizationId} />
        </div>
      </Card>

      <Card className="mt-8 p-8">
        <h2 className="text-sm font-semibold text-slate-900">Access requests</h2>
        <p className="mt-1 text-sm text-slate-500">Doctors and healthcare staff requesting to join your hospital.</p>
        <div className="mt-6">
          <OrgAccessRequestsManager organizationId={organizationId} />
        </div>
      </Card>
    </div>
  );
}

function HospitalOverviewCard({ organizationId }: { organizationId: string }) {
  const [overview, setOverview] = useState<HospitalOverview | null>(null);

  useEffect(() => {
    setOverview(null);
    api(`/api/organizations/${organizationId}/overview`).then(setOverview);
  }, [organizationId]);

  return (
    <Card className="mt-8 p-8">
      <h2 className="text-sm font-semibold text-slate-900">Overview</h2>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {STATS.map((s) => (
          <div key={s.key} className="rounded-xl border border-slate-200 p-4">
            <s.icon className="h-4 w-4 text-blue-600" />
            <p className="mt-2 text-xl font-semibold text-slate-900">{overview ? overview[s.key] : "—"}</p>
            <p className="text-xs text-slate-500">{s.label}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

function HospitalInfoCard({ organizationId }: { organizationId: string }) {
  const [name, setName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLoading(true);
    setSaved(false);
    api(`/api/organizations/${organizationId}`)
      .then((org) => {
        setName(org.name);
        setContactEmail(org.contactEmail ?? "");
      })
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, [organizationId]);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSaved(false);
    setSaving(true);
    try {
      await api(`/api/organizations/${organizationId}/info`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, contactEmail }),
      });
      setSaved(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="mt-12 p-8">
      <h2 className="text-sm font-semibold text-slate-900">Hospital information</h2>
      {loading ? (
        <p className="mt-4 text-sm text-slate-500">Loading...</p>
      ) : (
        <form onSubmit={handleSave} className="mt-6 flex flex-wrap items-end gap-3">
          <div className="w-64">
            <Input id="hospitalName" label="Hospital name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="w-64">
            <Input
              id="hospitalContactEmail"
              label="Contact email"
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
            />
          </div>
          <Button type="submit" loading={saving}>
            Save
          </Button>
          {saved && <span className="text-xs font-medium text-teal-600">Saved</span>}
        </form>
      )}
      {error && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </Card>
  );
}
