"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle } from "lucide-react";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { api } from "@/lib/api";
import type { OrgRole } from "@/lib/types";

// Convenience suggestions only — hospitals define their own roles and permissions, so this list is
// never enforced or hardcoded server-side; the free-text field below lets an admin add any key.
const SUGGESTED_PERMISSIONS = [
  "manage_users",
  "manage_roles",
  "approve_access_requests",
  "manage_access",
  "view_patient",
  "view_vitals",
  "view_labs",
  "view_ecg",
  "edit_clinical_data",
];

interface OrgRolesManagerProps {
  organizationId: string;
}

export default function OrgRolesManager({ organizationId }: OrgRolesManagerProps) {
  const [roles, setRoles] = useState<OrgRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editingRoleId, setEditingRoleId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [permissions, setPermissions] = useState<Record<string, boolean>>({});
  const [customKey, setCustomKey] = useState("");
  const [saving, setSaving] = useState(false);

  function loadRoles() {
    return api(`/api/organizations/${organizationId}/roles?status=all`)
      .then(setRoles)
      .catch((err) => setError((err as Error).message));
  }

  useEffect(() => {
    loadRoles().finally(() => setLoading(false));
  }, [organizationId]);

  function resetForm() {
    setEditingRoleId(null);
    setName("");
    setPermissions({});
    setCustomKey("");
  }

  function startEdit(role: OrgRole) {
    setEditingRoleId(role._id);
    setName(role.name);
    setPermissions(role.permissions ?? {});
    setCustomKey("");
  }

  function addCustomKey() {
    const key = customKey.trim();
    if (!key) return;
    setPermissions((prev) => ({ ...prev, [key]: true }));
    setCustomKey("");
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (name.trim().length < 2) {
      setError("Role name is required");
      return;
    }
    setSaving(true);
    try {
      if (editingRoleId) {
        await api(`/api/organizations/${organizationId}/roles/${editingRoleId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, permissions }),
        });
      } else {
        await api(`/api/organizations/${organizationId}/roles`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, permissions }),
        });
      }
      resetForm();
      await loadRoles();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStatus(role: OrgRole) {
    await api(`/api/organizations/${organizationId}/roles/${role._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: role.status === "active" ? "disabled" : "active" }),
    });
    await loadRoles();
  }

  const displayedKeys = Array.from(new Set([...SUGGESTED_PERMISSIONS, ...Object.keys(permissions)]));

  return (
    <div>
      {error && (
        <div className="mb-3 flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <p className="text-xs text-slate-400">Loading roles...</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {roles.length === 0 ? (
            <li className="text-xs text-slate-400">No roles yet.</li>
          ) : (
            roles.map((r) => (
              <li key={r._id} className="flex items-start justify-between gap-2 text-xs text-slate-600">
                <span>
                  <span className={r.status === "disabled" ? "text-slate-400 line-through" : "font-medium"}>
                    {r.name}
                  </span>{" "}
                  — {r.permissions ? Object.keys(r.permissions).filter((k) => r.permissions?.[k]).join(", ") || "no permissions" : ""}
                </span>
                <span className="flex shrink-0 gap-2">
                  <button type="button" onClick={() => startEdit(r)} className="font-medium text-blue-600 hover:text-blue-700">
                    Edit
                  </button>
                  <button type="button" onClick={() => handleToggleStatus(r)} className="font-medium text-slate-500 hover:text-slate-700">
                    {r.status === "active" ? "Disable" : "Enable"}
                  </button>
                </span>
              </li>
            ))
          )}
        </ul>
      )}

      <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3">
        <Input
          id={`roleName-${organizationId}`}
          label={editingRoleId ? "Edit role name" : "New role name"}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <div>
          <p className="mb-1.5 text-xs font-medium text-slate-700">Permissions</p>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5">
            {displayedKeys.map((key) => (
              <label key={key} className="flex items-center gap-1.5 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={!!permissions[key]}
                  onChange={(e) => setPermissions((prev) => ({ ...prev, [key]: e.target.checked }))}
                />
                {key}
              </label>
            ))}
          </div>
          <div className="mt-2 flex items-end gap-2">
            <div className="w-48">
              <Input
                id={`customPermission-${organizationId}`}
                label="Add custom permission key"
                value={customKey}
                onChange={(e) => setCustomKey(e.target.value)}
              />
            </div>
            <Button type="button" variant="secondary" size="md" onClick={addCustomKey}>
              Add
            </Button>
          </div>
        </div>
        <div className="flex gap-2">
          <Button type="submit" size="md" loading={saving} className="w-fit">
            {editingRoleId ? "Save role" : "Create role"}
          </Button>
          {editingRoleId && (
            <Button type="button" variant="secondary" size="md" onClick={resetForm} className="w-fit">
              Cancel
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
