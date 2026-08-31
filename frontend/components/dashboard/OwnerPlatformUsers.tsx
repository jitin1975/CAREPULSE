"use client";

import { useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";
import Card from "@/components/ui/Card";
import { api } from "@/lib/api";
import type { PlatformUser } from "@/lib/types";

interface OwnerPlatformUsersProps {
  currentUserId: string;
}

export default function OwnerPlatformUsers({ currentUserId }: OwnerPlatformUsersProps) {
  const [users, setUsers] = useState<PlatformUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  function loadUsers() {
    return api("/api/platform/users")
      .then(setUsers)
      .catch((err) => setError((err as Error).message));
  }

  useEffect(() => {
    loadUsers().finally(() => setLoading(false));
  }, []);

  async function handleToggleOwner(user: PlatformUser) {
    setError("");
    try {
      await api(`/api/platform/users/${user._id}/owner-access`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPlatformOwner: !user.isPlatformOwner }),
      });
      await loadUsers();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <Card className="mt-8 p-8">
      <h2 className="text-sm font-semibold text-slate-900">Platform users</h2>
      <p className="mt-1 text-sm text-slate-500">Grant or revoke platform-level Owner access.</p>

      {error && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="mt-6">
        {loading ? (
          <p className="text-sm text-slate-500">Loading...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="text-xs text-slate-400">
                  <th className="pb-2 font-medium">Name</th>
                  <th className="pb-2 font-medium">Email</th>
                  <th className="pb-2 font-medium">Type</th>
                  <th className="pb-2 font-medium">Status</th>
                  <th className="pb-2 font-medium">Owner access</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id} className="border-t border-slate-100">
                    <td className="py-2 text-slate-700">{u.name}</td>
                    <td className="py-2 text-slate-500">{u.email}</td>
                    <td className="py-2 text-slate-500">{u.accountType}</td>
                    <td className="py-2 text-slate-500">{u.accountStatus}</td>
                    <td className="py-2">
                      {u._id === currentUserId ? (
                        <span className="text-xs text-slate-400">(you)</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleToggleOwner(u)}
                          disabled={!u.isPlatformOwner && u.accountType !== "doctor"}
                          className={`text-xs font-medium disabled:cursor-not-allowed disabled:text-slate-300 ${
                            u.isPlatformOwner ? "text-red-600 hover:text-red-700" : "text-blue-600 hover:text-blue-700"
                          }`}
                        >
                          {u.isPlatformOwner ? "Revoke owner access" : "Grant owner access"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Card>
  );
}
