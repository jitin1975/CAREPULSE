"use client";

import { Stethoscope, User } from "lucide-react";

export type AuthPath = "patient" | "doctor";

interface AuthPathSelectorProps {
  value: AuthPath;
  onChange: (path: AuthPath) => void;
  disabled?: boolean;
}

const PATHS: { key: AuthPath; label: string; icon: typeof User }[] = [
  { key: "patient", label: "Patient", icon: User },
  { key: "doctor", label: "Doctor / Healthcare Staff", icon: Stethoscope },
];

export default function AuthPathSelector({ value, onChange, disabled }: AuthPathSelectorProps) {
  return (
    <div className="mb-6 grid grid-cols-2 gap-3">
      {PATHS.map((path) => {
        const selected = value === path.key;
        return (
          <button
            key={path.key}
            type="button"
            disabled={disabled}
            onClick={() => onChange(path.key)}
            className={`flex flex-col items-center gap-2 rounded-xl border p-4 text-center transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
              selected
                ? "border-blue-300 bg-blue-50/60 ring-2 ring-blue-100"
                : "border-slate-200 bg-white hover:border-slate-300"
            }`}
          >
            <path.icon className={`h-5 w-5 ${selected ? "text-blue-600" : "text-slate-400"}`} />
            <span className={`text-sm font-medium ${selected ? "text-slate-900" : "text-slate-600"}`}>
              {path.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
