import { Schema, model, InferSchemaType } from "mongoose";

export const VITAL_TYPES = [
  "spo2",
  "heart_rate",
  "respiratory_rate",
  "blood_pressure",
  "body_temperature",
  "blood_glucose",
] as const;

export type VitalType = (typeof VITAL_TYPES)[number];

// Canonical unit per type — derived server-side, never trusted from client input, so stored data
// stays consistent regardless of how a reading was entered.
export const VITAL_UNITS: Record<VitalType, string> = {
  spo2: "%",
  heart_rate: "bpm",
  respiratory_rate: "breaths/min",
  blood_pressure: "mmHg",
  body_temperature: "°C",
  blood_glucose: "mg/dL",
};

// Where a reading came from. "manual"/"simulated" are entered by a person for this milestone;
// "device" is reserved for a future wearable/monitor ingestion path so the same model and read APIs
// can serve both without a schema change later.
export const VITAL_SOURCES = ["manual", "simulated", "device"] as const;
export type VitalSource = (typeof VITAL_SOURCES)[number];

const vitalSchema = new Schema(
  {
    patientId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: VITAL_TYPES, required: true },
    value: { type: Number, required: true },
    // only populated for types with a second component (currently just blood_pressure's diastolic
    // reading; value holds systolic)
    secondaryValue: { type: Number },
    unit: { type: String, required: true },
    source: { type: String, enum: VITAL_SOURCES, default: "manual" },
    // who/what submitted the reading — a patient today, a device or staff member later
    recordedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    // when the reading was taken, as opposed to createdAt (when it was saved to the DB) — lets
    // backfilled or device-batched readings carry their real timestamp
    recordedAt: { type: Date, required: true, default: Date.now },
  },
  { timestamps: true }
);

vitalSchema.index({ patientId: 1, type: 1, recordedAt: -1 });

export type Vital = InferSchemaType<typeof vitalSchema>;
export default model("Vital", vitalSchema);
