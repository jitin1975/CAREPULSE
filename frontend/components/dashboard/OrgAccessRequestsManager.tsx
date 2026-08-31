"use client";

import { useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";
import { api } from "@/lib/api";
import type { AccessRequestItem } from "@/lib/types";

interface OrgAccessRequestsManagerProps {
  organizationId: string;
}

export default function OrgAccessRequestsManager({ organizationId }: OrgAccessRequestsManagerProps) {
  const [requests, setRequests] = useState<AccessRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  function loadRequests() {
    // no status param -> backend defaults to "pending", exactly what this panel needs
    return api(`/api/access-requests?organizationId=${organizationId}`)
      .then(setRequests)
      .catch((err) => setError((err as Error).message));
  }

  useEffect(() => {
    loadRequests().finally(() => setLoading(false));
  }, [organizationId]);

  async function handleReview(id: string, action: "approve" | "reject") {
    setError("");
    try {
      await api(`/api/access-requests/${id}/${action}`, { method: "PATCH" });
      await loadRequests();
    } catch (err) {
      setError((err as Error).message);
    }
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
        <p className="text-xs text-slate-400">Loading requests...</p>
      ) : requests.length === 0 ? (
        <p className="text-xs text-slate-400">No pending access requests.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {requests.map((req) => {
            const requester = typeof req.requesterId === "string" ? null : req.requesterId;
            const role = typeof req.requestedRoleId === "string" || !req.requestedRoleId ? null : req.requestedRoleId;
            return (
              <li
                key={req._id}
                className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 px-3 py-2 text-xs text-slate-600"
              >
                <span>
                  {requester ? `${requester.name} — ${requester.email}` : "Unknown requester"} wants{" "}
                  <span className="font-medium">{role?.name ?? "a role"}</span>
                </span>
                <span className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => handleReview(req._id, "approve")}
                    className="font-medium text-teal-600 hover:text-teal-700"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReview(req._id, "reject")}
                    className="font-medium text-red-600 hover:text-red-700"
                  >
                    Reject
                  </button>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
