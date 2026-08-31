"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, Check, CheckCircle2 } from "lucide-react";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import OtpInput from "@/components/ui/OtpInput";
import AuthPathSelector, { type AuthPath } from "@/components/auth/AuthPathSelector";
import type { Organization, OrgRole } from "@/lib/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Step = "details" | "otp" | "password" | "access" | "consent";

async function postJson(path: string, body: unknown, useProxy = false) {
  const res = await fetch(useProxy ? path : `${API_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: useProxy ? "include" : "same-origin",
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Something went wrong");
  return data;
}

function StepIndicator({ current, steps }: { current: Step; steps: { key: Step; label: string }[] }) {
  const currentIndex = steps.findIndex((s) => s.key === current);

  return (
    <div className="mb-8 flex items-center">
      {steps.map((step, i) => (
        <div key={step.key} className="flex flex-1 items-center last:flex-none">
          <div className="flex flex-col items-center gap-1.5">
            <div
              className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold transition-colors ${
                i < currentIndex
                  ? "bg-teal-500 text-white"
                  : i === currentIndex
                    ? "bg-gradient-to-br from-blue-600 to-teal-500 text-white"
                    : "bg-slate-100 text-slate-400"
              }`}
            >
              {i < currentIndex ? <Check className="h-3.5 w-3.5" /> : i + 1}
            </div>
            <span
              className={`text-[11px] font-medium ${
                i <= currentIndex ? "text-slate-700" : "text-slate-400"
              }`}
            >
              {step.label}
            </span>
          </div>
          {i < steps.length - 1 && (
            <div
              className={`mx-2 h-0.5 flex-1 rounded-full transition-colors ${
                i < currentIndex ? "bg-teal-500" : "bg-slate-100"
              }`}
              style={{ marginBottom: 18 }}
            />
          )}
        </div>
      ))}
    </div>
  );
}

export default function RegisterForm() {
  const router = useRouter();
  const [accountType, setAccountType] = useState<AuthPath>("patient");
  const [step, setStep] = useState<Step>("details");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [info, setInfo] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // doctor access-request step
  const [accessMode, setAccessMode] = useState<"hospital" | "independent">("hospital");
  const [hospitals, setHospitals] = useState<Organization[]>([]);
  const [selectedOrgId, setSelectedOrgId] = useState("");
  const [roles, setRoles] = useState<OrgRole[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState("");
  const [accessSubmitted, setAccessSubmitted] = useState(false);

  // patient consent-onboarding step
  const [wantsConsent, setWantsConsent] = useState<boolean | null>(null);
  const [recipientEmail, setRecipientEmail] = useState("");
  const [consentSubmitted, setConsentSubmitted] = useState(false);

  const steps: { key: Step; label: string }[] =
    accountType === "doctor"
      ? [
          { key: "details", label: "Details" },
          { key: "otp", label: "Verify" },
          { key: "password", label: "Password" },
          { key: "access", label: "Access" },
        ]
      : [
          { key: "details", label: "Details" },
          { key: "otp", label: "Verify" },
          { key: "password", label: "Password" },
          { key: "consent", label: "Sharing" },
        ];

  const selectedOrg = hospitals.find((h) => h._id === selectedOrgId);

  useEffect(() => {
    if (step !== "access" || accessMode !== "hospital") return;
    fetch("/api/organizations?type=hospital", { credentials: "include" })
      .then((res) => res.json())
      .then(setHospitals)
      .catch(() => setFormError("Could not load hospitals"));
  }, [step, accessMode]);

  useEffect(() => {
    if (!selectedOrgId) {
      setRoles([]);
      setSelectedRoleId("");
      return;
    }
    fetch(`/api/organizations/${selectedOrgId}/roles`, { credentials: "include" })
      .then((res) => res.json())
      .then(setRoles)
      .catch(() => setFormError("Could not load roles for this hospital"));
  }, [selectedOrgId]);

  async function handleDetailsSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError("");

    const errors: Record<string, string> = {};
    if (name.trim().length < 2) errors.name = "Name must be at least 2 characters";
    if (!EMAIL_REGEX.test(email)) errors.email = "Enter a valid email address";
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      await postJson("/api/auth/register/start", { name, email });
      setStep("otp");
      setInfo(`We sent a 6-digit code to ${email}.`);
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleOtpSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError("");

    if (otp.length !== 6) {
      setFieldErrors({ otp: "Enter the 6-digit code" });
      return;
    }
    setFieldErrors({});

    setSubmitting(true);
    try {
      await postJson("/api/auth/register/verify-otp", { email, otp });
      setStep("password");
      setInfo("");
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    setFormError("");
    setInfo("");
    setSubmitting(true);
    try {
      await postJson("/api/auth/register/resend-otp", { email });
      setInfo("A new code has been sent.");
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePasswordSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError("");

    const errors: Record<string, string> = {};
    if (password.length < 8) errors.password = "Password must be at least 8 characters";
    if (password !== confirmPassword) errors.confirmPassword = "Passwords do not match";
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      await postJson("/api/auth/register/complete", { email, password, confirmPassword, accountType });

      // Both paths sign themselves in right after registering (same-origin, so the session cookie
      // works on subsequent calls) — patients need this for the consent-onboarding step below to hit
      // the authenticated /api/consent endpoint, doctors need it for the access-request step.
      await postJson("/api/auth/login", { email, password }, true);
      setStep(accountType === "patient" ? "consent" : "access");
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAccessSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError("");

    if (accessMode === "hospital" && !selectedRoleId) {
      setFieldErrors({ role: "Select a role" });
      return;
    }
    setFieldErrors({});

    setSubmitting(true);
    try {
      if (accessMode === "hospital") {
        await postJson(
          "/api/access-requests",
          { requestType: "org_membership", organizationId: selectedOrgId, requestedRoleId: selectedRoleId },
          true
        );
      } else {
        await postJson("/api/access-requests", { requestType: "independent_doctor" }, true);
      }
      setAccessSubmitted(true);
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConsentSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError("");

    if (!EMAIL_REGEX.test(recipientEmail)) {
      setFieldErrors({ recipientEmail: "Enter a valid email address" });
      return;
    }
    setFieldErrors({});

    setSubmitting(true);
    try {
      await postJson("/api/consent", { recipientEmail }, true);
      setConsentSubmitted(true);
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  function goToDashboard() {
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div>
      {step === "details" && (
        <AuthPathSelector value={accountType} onChange={setAccountType} disabled={submitting} />
      )}

      <StepIndicator current={step} steps={steps} />

      {formError && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      {info && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-teal-100 bg-teal-50 px-4 py-3 text-sm text-teal-700">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{info}</span>
        </div>
      )}

      {step === "details" && (
        <form onSubmit={handleDetailsSubmit} className="flex flex-col gap-5" noValidate>
          <Input
            id="name"
            label="Full name"
            placeholder="Jane Doe"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={fieldErrors.name}
          />
          <Input
            id="email"
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={fieldErrors.email}
          />
          <Button type="submit" size="lg" loading={submitting} className="mt-1 w-full">
            {submitting ? "Sending code..." : "Send verification code"}
          </Button>
        </form>
      )}

      {step === "otp" && (
        <form onSubmit={handleOtpSubmit} className="flex flex-col gap-5" noValidate>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-slate-700">Verification code</label>
            <OtpInput value={otp} onChange={setOtp} disabled={submitting} />
            {fieldErrors.otp && <p className="text-xs text-red-600">{fieldErrors.otp}</p>}
          </div>

          <Button type="submit" size="lg" loading={submitting} className="w-full">
            {submitting ? "Verifying..." : "Verify"}
          </Button>
          <button
            type="button"
            onClick={handleResend}
            disabled={submitting}
            className="text-center text-sm font-medium text-blue-600 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Resend code
          </button>
        </form>
      )}

      {step === "password" && (
        <form onSubmit={handlePasswordSubmit} className="flex flex-col gap-5" noValidate>
          <Input
            id="password"
            label="Password"
            type="password"
            autoComplete="new-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={fieldErrors.password}
            hint={!fieldErrors.password ? "At least 8 characters" : undefined}
          />
          <Input
            id="confirmPassword"
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            placeholder="••••••••"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={fieldErrors.confirmPassword}
          />
          <Button type="submit" size="lg" loading={submitting} className="mt-1 w-full">
            {submitting ? "Creating account..." : "Create account"}
          </Button>
        </form>
      )}

      {step === "access" && !accessSubmitted && (
        <form onSubmit={handleAccessSubmit} className="flex flex-col gap-5" noValidate>
          <p className="text-sm text-slate-500">
            Request access to a hospital, or continue as an independent doctor. You can skip this
            for now and do it later.
          </p>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setAccessMode("hospital")}
              className={`rounded-xl border p-3 text-sm font-medium transition-colors ${
                accessMode === "hospital"
                  ? "border-blue-300 bg-blue-50/60 text-slate-900 ring-2 ring-blue-100"
                  : "border-slate-200 text-slate-600 hover:border-slate-300"
              }`}
            >
              Join a hospital
            </button>
            <button
              type="button"
              onClick={() => setAccessMode("independent")}
              className={`rounded-xl border p-3 text-sm font-medium transition-colors ${
                accessMode === "independent"
                  ? "border-blue-300 bg-blue-50/60 text-slate-900 ring-2 ring-blue-100"
                  : "border-slate-200 text-slate-600 hover:border-slate-300"
              }`}
            >
              Independent doctor
            </button>
          </div>

          {accessMode === "hospital" && (
            <>
              <Select
                id="hospital"
                label="Hospital"
                value={selectedOrgId}
                onChange={(e) => setSelectedOrgId(e.target.value)}
              >
                <option value="">Select a hospital</option>
                {hospitals.map((h) => (
                  <option key={h._id} value={h._id}>
                    {h.name}
                  </option>
                ))}
              </Select>

              {selectedOrg && (
                <p className="text-xs text-slate-500">
                  Request will be reviewed by: {selectedOrg.contactEmail || "hospital management"}
                </p>
              )}

              {selectedOrgId && (
                <Select
                  id="role"
                  label="Requested role"
                  value={selectedRoleId}
                  onChange={(e) => setSelectedRoleId(e.target.value)}
                  error={fieldErrors.role}
                >
                  <option value="">Select a role</option>
                  {roles.map((r) => (
                    <option key={r._id} value={r._id}>
                      {r.name}
                    </option>
                  ))}
                </Select>
              )}
            </>
          )}

          {accessMode === "independent" && (
            <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
              Your request will be sent to the CarePulse platform team for approval.
            </p>
          )}

          <Button type="submit" size="lg" loading={submitting} className="w-full">
            {submitting ? "Submitting..." : "Submit request"}
          </Button>
          <button
            type="button"
            onClick={goToDashboard}
            className="text-center text-sm font-medium text-slate-500 hover:text-slate-700"
          >
            Skip for now
          </button>
        </form>
      )}

      {step === "access" && accessSubmitted && (
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-50 to-teal-50 text-blue-600">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <p className="text-sm text-slate-600">
            Your access request has been submitted and is pending approval.
          </p>
          <Button size="lg" onClick={goToDashboard} className="w-full">
            Go to dashboard
          </Button>
        </div>
      )}

      {step === "consent" && wantsConsent === null && (
        <div className="flex flex-col gap-5 text-center">
          <p className="text-sm text-slate-600">
            Would you like to share your health information with a doctor now?
          </p>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="secondary" size="lg" onClick={goToDashboard}>
              No, skip
            </Button>
            <Button size="lg" onClick={() => setWantsConsent(true)}>
              Yes
            </Button>
          </div>
        </div>
      )}

      {step === "consent" && wantsConsent === true && !consentSubmitted && (
        <form onSubmit={handleConsentSubmit} className="flex flex-col gap-5" noValidate>
          <Input
            id="recipientEmail"
            label="Doctor's email"
            type="email"
            autoComplete="email"
            placeholder="doctor@example.com"
            value={recipientEmail}
            onChange={(e) => setRecipientEmail(e.target.value)}
            error={fieldErrors.recipientEmail}
          />
          <Button type="submit" size="lg" loading={submitting} className="w-full">
            {submitting ? "Sharing..." : "Share access"}
          </Button>
          <button
            type="button"
            onClick={goToDashboard}
            className="text-center text-sm font-medium text-slate-500 hover:text-slate-700"
          >
            Skip for now
          </button>
        </form>
      )}

      {step === "consent" && consentSubmitted && (
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-50 to-teal-50 text-blue-600">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <p className="text-sm text-slate-600">
            Access shared. You can manage this anytime from your dashboard.
          </p>
          <Button size="lg" onClick={goToDashboard} className="w-full">
            Go to dashboard
          </Button>
        </div>
      )}

      {step !== "access" && step !== "consent" && (
        <p className="mt-6 text-center text-sm text-slate-500">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-blue-600 hover:text-blue-700">
            Log in
          </Link>
        </p>
      )}
    </div>
  );
}
