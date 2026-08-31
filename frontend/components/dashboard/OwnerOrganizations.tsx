"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, ChevronDown, ChevronRight } from "lucide-react";
import Card from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import OrgRolesManager from "@/components/dashboard/OrgRolesManager";
import OrgMembersManager from "@/components/dashboard/OrgMembersManager";
import { api } from "@/lib/api";
import type { Organization } from "@/lib/types";

const ORG_TYPES: Organization["type"][] = ["hospital", "pharmacy", "independent", "other"];

export default function OwnerOrganizations() {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState("");

  const [name, setName] = useState("");
  const [type, setType] = useState<Organization["type"]>("hospital");
  const [contactEmail, setContactEmail] = useState("");
  const [createError, setCreateError] = useState("");
  const [creating, setCreating] = useState(false);

  const [expandedId, setExpandedId] = useState<string | null>(null);

  function loadOrganizations() {
    return api("/api/organizations?status=all")
      .then(setOrganizations)
      .catch((err) => setListError((err as Error).message));
  }

  useEffect(() => {
    loadOrganizations().finally(() => setLoading(false));
  }, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setCreateError("");
    if (name.trim().length < 2) {
      setCreateError("Organization name is required");
      return;
    }
    setCreating(true);
    try {
      await api("/api/organizations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, type, contactEmail: contactEmail || undefined }),
      });
      setName("");
      setContactEmail("");
      await loadOrganizations();
    } catch (err) {
      setCreateError((err as Error).message);
    } finally {
      setCreating(false);
    }
  }

  async function handleToggleStatus(org: Organization) {
    const nextStatus = org.status === "active" ? "disabled" : "active";
    await api(`/api/organizations/${org._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    await loadOrganizations();
  }

  return (
    <Card className="mt-8 p-8">
      <h2 className="text-sm font-semibold text-slate-900">Organizations</h2>
      <p className="mt-1 text-sm text-slate-500">Create hospitals and other organizations, and manage their status.</p>

      <form onSubmit={handleCreate} className="mt-6 flex flex-wrap items-end gap-3">
        <div className="w-48">
          <Input id="orgName" label="Name" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="w-40">
          <Select id="orgType" label="Type" value={type} onChange={(e) => setType(e.target.value as Organization["type"])}>
            {ORG_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
        </div>
        <div className="w-56">
          <Input
            id="orgContactEmail"
            label="Contact email (optional)"
            type="email"
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
          />
        </div>
        <Button type="submit" loading={creating}>
          Create organization
        </Button>
      </form>

      {createError && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{createError}</span>
        </div>
      )}

      <div className="mt-6">
        {loading ? (
          <p className="text-sm text-slate-500">Loading...</p>
        ) : listError ? (
          <p className="text-sm text-red-600">{listError}</p>
        ) : organizations.length === 0 ? (
          <p className="text-sm text-slate-500">No organizations yet.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {organizations.map((org) => (
              <li key={org._id} className="rounded-xl border border-slate-200">
                <div className="flex items-center justify-between px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setExpandedId(expandedId === org._id ? null : org._id)}
                    className="flex flex-1 items-center gap-2 text-left"
                  >
                    {expandedId === org._id ? (
                      <ChevronDown className="h-4 w-4 text-slate-400" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    )}
                    <span className="text-sm font-medium text-slate-800">{org.name}</span>
                    <span className="text-xs text-slate-400">{org.type}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        org.status === "active" ? "bg-teal-50 text-teal-700" : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {org.status}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(org)}
                    className="text-xs font-medium text-blue-600 hover:text-blue-700"
                  >
                    {org.status === "active" ? "Disable" : "Activate"}
                  </button>
                </div>
                {expandedId === org._id && (
                  <div className="grid gap-6 border-t border-slate-100 px-4 py-5 sm:grid-cols-2">
                    <div>
                      <h3 className="text-xs font-semibold text-slate-600">Roles</h3>
                      <div className="mt-2">
                        <OrgRolesManager organizationId={org._id} />
                      </div>
                    </div>
                    <div>
                      <h3 className="text-xs font-semibold text-slate-600">Members</h3>
                      <div className="mt-2">
                        <OrgMembersManager organizationId={org._id} />
                      </div>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}
