"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, Activity } from "lucide-react";
import Card from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import type { Vital, VitalType } from "@/lib/types";

const VITAL_LABELS: Record<VitalType, string> = {
  spo2: "SpO₂",
  heart_rate: "Heart Rate",
  respiratory_rate: "Respiratory Rate",
  blood_pressure: "Blood Pressure",
  body_temperature: "Body Temperature",
  blood_glucose: "Blood Glucose",
};

const VITAL_TYPES = Object.keys(VITAL_LABELS) as VitalType[];

function formatReading(v: Vital) {
  if (v.type === "blood_pressure") return `${v.value}/${v.secondaryValue} ${v.unit}`;
  return `${v.value} ${v.unit}`;
}

interface VitalsPanelProps {
  patientId: string;
}

export default function VitalsPanel({ patientId }: VitalsPanelProps) {
  const [latest, setLatest] = useState<Vital[]>([]);
  const [history, setHistory] = useState<Vital[]>([]);
  const [loading, setLoading] = useState(true);

  const [type, setType] = useState<VitalType>("heart_rate");
  const [value, setValue] = useState("");
  const [secondaryValue, setSecondaryValue] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function loadVitals() {
    return Promise.all([
      fetch(`/api/vitals/patients/${patientId}/latest`, { credentials: "include" }).then((res) => res.json()),
      fetch(`/api/vitals/patients/${patientId}?limit=20`, { credentials: "include" }).then((res) => res.json()),
    ]).then(([latestData, historyData]) => {
      setLatest(latestData);
      setHistory(historyData);
    });
  }

  useEffect(() => {
    loadVitals().finally(() => setLoading(false));
  }, [patientId]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError("");

    const numValue = Number(value);
    if (!value || Number.isNaN(numValue)) {
      setFieldError("Enter a valid number");
      return;
    }
    if (type === "blood_pressure" && (!secondaryValue || Number.isNaN(Number(secondaryValue)))) {
      setFieldError("Enter a valid diastolic number");
      return;
    }
    setFieldError("");

    setSubmitting(true);
    try {
      const res = await fetch("/api/vitals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          type,
          value: numValue,
          ...(type === "blood_pressure" ? { secondaryValue: Number(secondaryValue) } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Something went wrong");
      setValue("");
      setSecondaryValue("");
      await loadVitals();
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="mt-8 p-8">
      <div className="flex items-center gap-2">
        <Activity className="h-4 w-4 text-blue-600" />
        <h2 className="text-sm font-semibold text-slate-900">Vitals</h2>
      </div>
      <p className="mt-1 text-sm text-slate-500">Your current readings and recent history.</p>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {VITAL_TYPES.map((t) => {
          const reading = latest.find((v) => v.type === t);
          return (
            <div key={t} className="rounded-xl border border-slate-200 p-4">
              <p className="text-xs font-medium text-slate-500">{VITAL_LABELS[t]}</p>
              <p className="mt-1 text-lg font-semibold text-slate-900">
                {reading ? formatReading(reading) : "—"}
              </p>
            </div>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="mt-6 flex flex-wrap items-end gap-3">
        <div className="w-48">
          <Select
            id="vitalType"
            label="Vital"
            value={type}
            onChange={(e) => setType(e.target.value as VitalType)}
          >
            {VITAL_TYPES.map((t) => (
              <option key={t} value={t}>
                {VITAL_LABELS[t]}
              </option>
            ))}
          </Select>
        </div>
        <div className="w-32">
          <Input
            id="value"
            label={type === "blood_pressure" ? "Systolic" : "Value"}
            type="number"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            error={fieldError}
          />
        </div>
        {type === "blood_pressure" && (
          <div className="w-32">
            <Input
              id="secondaryValue"
              label="Diastolic"
              type="number"
              value={secondaryValue}
              onChange={(e) => setSecondaryValue(e.target.value)}
            />
          </div>
        )}
        <Button type="submit" loading={submitting}>
          Add reading
        </Button>
      </form>

      {formError && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      <div className="mt-6">
        <h3 className="text-xs font-medium text-slate-500">Recent history</h3>
        {loading ? (
          <p className="mt-2 text-sm text-slate-500">Loading...</p>
        ) : history.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">No readings recorded yet.</p>
        ) : (
          <ul className="mt-2 flex flex-col gap-1.5">
            {history.map((v) => (
              <li
                key={v._id}
                className="flex items-center justify-between rounded-lg px-3 py-1.5 text-sm text-slate-600 odd:bg-slate-50"
              >
                <span>{VITAL_LABELS[v.type]}</span>
                <span className="font-medium text-slate-800">{formatReading(v)}</span>
                <span className="text-xs text-slate-400">
                  {new Date(v.recordedAt).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}
