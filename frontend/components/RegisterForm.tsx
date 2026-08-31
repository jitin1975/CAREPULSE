"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, Check, CheckCircle2 } from "lucide-react";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import OtpInput from "@/components/ui/OtpInput";

const API_URL = process.env.NEXT_PUBLIC_API_URL;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Step = "details" | "otp" | "password";

const STEPS: { key: Step; label: string }[] = [
  { key: "details", label: "Details" },
  { key: "otp", label: "Verify" },
  { key: "password", label: "Password" },
];

async function postJson(path: string, body: unknown) {
  const res = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Something went wrong");
  return data;
}

function StepIndicator({ current }: { current: Step }) {
  const currentIndex = STEPS.findIndex((s) => s.key === current);

  return (
    <div className="mb-8 flex items-center">
      {STEPS.map((step, i) => (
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
          {i < STEPS.length - 1 && (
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
      await postJson("/api/auth/register/complete", { email, password, confirmPassword });
      router.push("/login");
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <StepIndicator current={step} />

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

      <p className="mt-6 text-center text-sm text-slate-500">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-blue-600 hover:text-blue-700">
          Log in
        </Link>
      </p>
    </div>
  );
}
