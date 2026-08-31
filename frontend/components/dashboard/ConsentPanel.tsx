"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle } from "lucide-react";
import Card from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import type { PatientConsent } from "@/lib/types";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ConsentPanel() {
  const [consents, setConsents] = useState<PatientConsent[]>([]);
  const [loading, setLoading] = useState(true);
  const [recipientEmail, setRecipientEmail] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function loadConsents() {
    return fetch("/api/consent", { credentials: "include" })
      .then((res) => res.json())
      .then(setConsents)
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadConsents();
  }, []);

  async function handleGrant(e: FormEvent) {
    e.preventDefault();
    setFormError("");

    if (!EMAIL_REGEX.test(recipientEmail)) {
      setFieldError("Enter a valid email address");
      return;
    }
    setFieldError("");

    setSubmitting(true);
    try {
      const res = await fetch("/api/consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ recipientEmail }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Something went wrong");
      setRecipientEmail("");
      await loadConsents();
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRevoke(id: string) {
    await fetch(`/api/consent/${id}/revoke`, { method: "PATCH", credentials: "include" });
    await loadConsents();
  }

  const activeConsents = consents.filter((c) => c.status === "active");

  return (
    <Card className="mt-12 p-8">
      <h2 className="text-sm font-semibold text-slate-900">Data sharing</h2>
      <p className="mt-1 text-sm text-slate-500">Choose which doctors can see your health information.</p>

      <form onSubmit={handleGrant} className="mt-6 flex items-end gap-3">
        <div className="flex-1">
          <Input
            id="recipientEmail"
            label="Doctor's email"
            type="email"
            placeholder="doctor@example.com"
            value={recipientEmail}
            onChange={(e) => setRecipientEmail(e.target.value)}
            error={fieldError}
          />
        </div>
        <Button type="submit" loading={submitting}>
          Share
        </Button>
      </form>

      {formError && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      <div className="mt-6">
        {loading ? (
          <p className="text-sm text-slate-500">Loading...</p>
        ) : activeConsents.length === 0 ? (
          <p className="text-sm text-slate-500">No one has access to your data yet.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {activeConsents.map((c) => {
              const recipient = typeof c.recipientId === "string" ? null : c.recipientId;
              return (
                <li
                  key={c._id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-2.5"
                >
                  <span className="text-sm text-slate-700">
                    {recipient ? `${recipient.name} — ${recipient.email}` : "Unknown recipient"}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRevoke(c._id)}
                    className="text-xs font-medium text-red-600 hover:text-red-700"
                  >
                    Revoke
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Card>
  );
}
