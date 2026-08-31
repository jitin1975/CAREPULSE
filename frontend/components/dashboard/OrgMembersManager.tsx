"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle } from "lucide-react";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import { api } from "@/lib/api";
import type { OrgMember, OrgRole } from "@/lib/types";

interface OrgMembersManagerProps {
  organizationId: string;
}

export default function OrgMembersManager({ organizationId }: OrgMembersManagerProps) {
  const [members, setMembers] = useState<OrgMember[]>([]);
  const [roles, setRoles] = useState<OrgRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [email, setEmail] = useState("");
  const [roleId, setRoleId] = useState("");
  const [saving, setSaving] = useState(false);

  const [reassignId, setReassignId] = useState<string | null>(null);
  const [reassignRoleId, setReassignRoleId] = useState("");

  function loadData() {
    return Promise.all([
      api(`/api/organizations/${organizationId}/members`),
      api(`/api/organizations/${organizationId}/roles`), // active roles only — a disabled role can't be assigned
    ])
      .then(([m, r]) => {
        setMembers(m);
        setRoles(r);
      })
      .catch((err) => setError((err as Error).message));
  }

  useEffect(() => {
    loadData().finally(() => setLoading(false));
  }, [organizationId]);

  async function handleAddMember(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!email || !roleId) {
      setError("Email and role are required to add a member");
      return;
    }
    setSaving(true);
    try {
      await api(`/api/organizations/${organizationId}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, roleId }),
      });
      setEmail("");
      setRoleId("");
      await loadData();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function handleReassign(membershipId: string) {
    if (!reassignRoleId) return;
    await api(`/api/organizations/${organizationId}/members/${membershipId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roleId: reassignRoleId }),
    });
    setReassignId(null);
    setReassignRoleId("");
    await loadData();
  }

  async function handleToggleStatus(member: OrgMember) {
    await api(`/api/organizations/${organizationId}/members/${member._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: member.status === "active" ? "revoked" : "active" }),
    });
    await loadData();
  }

  return (
    <div>
      {error && (
        <div className="mb-3 flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <p className="text-xs text-slate-400">Loading members...</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {members.length === 0 ? (
            <li className="text-xs text-slate-400">No members yet.</li>
          ) : (
            members.map((m) => {
              const user = typeof m.userId === "string" ? null : m.userId;
              const role = typeof m.roleId === "string" || !m.roleId ? null : m.roleId;
              return (
                <li key={m._id} className="rounded-lg border border-slate-100 px-2.5 py-2 text-xs text-slate-600">
                  <div className="flex items-center justify-between gap-2">
                    <span>
                      {user ? `${user.name} — ${user.email}` : "Unknown user"} ({role?.name ?? "no role"},{" "}
                      <span className={m.status === "active" ? "text-teal-600" : "text-slate-400"}>{m.status}</span>)
                    </span>
                    <span className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setReassignId(reassignId === m._id ? null : m._id);
                          setReassignRoleId("");
                        }}
                        className="font-medium text-blue-600 hover:text-blue-700"
                      >
                        Change role
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(m)}
                        className="font-medium text-red-600 hover:text-red-700"
                      >
                        {m.status === "active" ? "Revoke" : "Reactivate"}
                      </button>
                    </span>
                  </div>
                  {reassignId === m._id && (
                    <div className="mt-2 flex items-end gap-2">
                      <div className="w-40">
                        <Select
                          id={`reassign-${m._id}`}
                          label="New role"
                          value={reassignRoleId}
                          onChange={(e) => setReassignRoleId(e.target.value)}
                        >
                          <option value="">Select a role</option>
                          {roles.map((r) => (
                            <option key={r._id} value={r._id}>
                              {r.name}
                            </option>
                          ))}
                        </Select>
                      </div>
                      <Button type="button" size="md" onClick={() => handleReassign(m._id)}>
                        Save
                      </Button>
                    </div>
                  )}
                </li>
              );
            })
          )}
        </ul>
      )}

      <form onSubmit={handleAddMember} className="mt-4 flex flex-col gap-3">
        <Input
          id={`memberEmail-${organizationId}`}
          label="User email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Select id={`memberRole-${organizationId}`} label="Role" value={roleId} onChange={(e) => setRoleId(e.target.value)}>
          <option value="">Select a role</option>
          {roles.map((r) => (
            <option key={r._id} value={r._id}>
              {r.name}
            </option>
          ))}
        </Select>
        <Button type="submit" size="md" loading={saving} className="w-fit">
          Add / update member
        </Button>
      </form>
    </div>
  );
}
