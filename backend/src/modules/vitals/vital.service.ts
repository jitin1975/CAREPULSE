import { Types } from "mongoose";
import Vital, { VITAL_TYPES, VITAL_UNITS, VitalType, VitalSource } from "./vital.model";
import User from "../users/User";
import OrganizationMembership from "../organizations/OrganizationMembership";
import PatientConsent from "../consent/PatientConsent";
import { hasPermission } from "../../shared/middleware/auth";

const VITALS_PERMISSION_KEY = "view_vitals";

// Loose sanity bounds for manually-entered readings — not clinical validation, just enough to catch
// obviously wrong input (e.g. a typo'd extra digit). Blood pressure uses [value, secondaryValue] as
// [systolic, diastolic]; every other type uses value alone.
const VITAL_BOUNDS: Record<VitalType, { min: number; max: number; secondary?: { min: number; max: number } }> = {
  spo2: { min: 0, max: 100 },
  heart_rate: { min: 20, max: 300 },
  respiratory_rate: { min: 4, max: 60 },
  blood_pressure: { min: 40, max: 300, secondary: { min: 20, max: 200 } },
  body_temperature: { min: 25, max: 45 },
  blood_glucose: { min: 10, max: 800 },
};

export interface RecordVitalInput {
  type: string;
  value: unknown;
  secondaryValue?: unknown;
  source?: unknown;
  recordedAt?: unknown;
}

export function validateVitalInput(input: RecordVitalInput):
  | { ok: true; type: VitalType; value: number; secondaryValue?: number; source: VitalSource; recordedAt: Date }
  | { ok: false; message: string } {
  const { type, value, secondaryValue, source, recordedAt } = input;

  if (typeof type !== "string" || !VITAL_TYPES.includes(type as VitalType)) {
    return { ok: false, message: `type must be one of: ${VITAL_TYPES.join(", ")}` };
  }
  const vitalType = type as VitalType;
  const bounds = VITAL_BOUNDS[vitalType];

  if (typeof value !== "number" || Number.isNaN(value) || value < bounds.min || value > bounds.max) {
    return { ok: false, message: `value must be a number between ${bounds.min} and ${bounds.max}` };
  }

  let parsedSecondary: number | undefined;
  if (vitalType === "blood_pressure") {
    if (
      typeof secondaryValue !== "number" ||
      Number.isNaN(secondaryValue) ||
      secondaryValue < bounds.secondary!.min ||
      secondaryValue > bounds.secondary!.max
    ) {
      return {
        ok: false,
        message: `secondaryValue (diastolic) must be a number between ${bounds.secondary!.min} and ${bounds.secondary!.max}`,
      };
    }
    parsedSecondary = secondaryValue;
  }

  let vitalSource: VitalSource = "manual";
  if (source !== undefined) {
    if (source !== "manual" && source !== "simulated") {
      return { ok: false, message: "source must be 'manual' or 'simulated'" };
    }
    vitalSource = source;
  }

  let parsedRecordedAt = new Date();
  if (recordedAt !== undefined) {
    if (typeof recordedAt !== "string" || Number.isNaN(Date.parse(recordedAt))) {
      return { ok: false, message: "recordedAt must be a valid date string" };
    }
    parsedRecordedAt = new Date(recordedAt);
  }

  return {
    ok: true,
    type: vitalType,
    value,
    secondaryValue: parsedSecondary,
    source: vitalSource,
    recordedAt: parsedRecordedAt,
  };
}

export async function recordVital(patientId: string, input: ReturnType<typeof validateVitalInput> & { ok: true }) {
  return Vital.create({
    patientId,
    type: input.type,
    value: input.value,
    secondaryValue: input.secondaryValue,
    unit: VITAL_UNITS[input.type],
    source: input.source,
    recordedBy: patientId,
    recordedAt: input.recordedAt,
  });
}

// A doctor's org role granting "view_vitals" somewhere, independent of which org — the patient's
// consent already names this specific doctor, so what's being re-checked here is only whether the
// doctor is currently an active, permitted clinical user at all (not tied to a particular hospital).
async function doctorHasAnyVitalsPermission(doctorId: string): Promise<boolean> {
  const memberships = await OrganizationMembership.find({ userId: doctorId, status: "active" });
  for (const membership of memberships) {
    const allowed = await hasPermission(doctorId, membership.organizationId.toString(), VITALS_PERMISSION_KEY);
    if (allowed) return true;
  }
  return false;
}

// The visibility rule this module exists to enforce: a patient always sees their own data; anyone
// else (doctor, hospital management, even the platform owner) only sees it when the patient has
// actively consented to that specific person AND that person currently holds an active org role with
// view_vitals permission. Neither role membership alone nor consent alone is sufficient — matches
// "organization membership, role permissions, and applicable patient consent" from the access model,
// and deliberately gives no automatic access to management or the platform owner.
export async function canViewPatientVitals(viewerId: string, patientId: string): Promise<boolean> {
  if (viewerId === patientId) {
    const viewer = await User.findById(viewerId).select("accountType");
    return viewer?.accountType === "patient";
  }

  const consent = await PatientConsent.findOne({
    patientId,
    recipientType: "user",
    recipientId: viewerId,
    status: "active",
  });
  if (!consent || consent.scope?.get(VITALS_PERMISSION_KEY) !== true) return false;

  return doctorHasAnyVitalsPermission(viewerId);
}

export async function listPatientVitals(
  patientId: string,
  options: { type?: string; limit?: number }
) {
  const filter: Record<string, unknown> = { patientId };
  if (options.type && (VITAL_TYPES as readonly string[]).includes(options.type)) {
    filter.type = options.type;
  }

  const limit = options.limit && options.limit > 0 ? Math.min(options.limit, 500) : 100;
  return Vital.find(filter).sort({ recordedAt: -1 }).limit(limit);
}

export async function latestPatientVitals(patientId: string) {
  return Vital.aggregate([
    { $match: { patientId: new Types.ObjectId(patientId) } },
    { $sort: { recordedAt: -1 } },
    { $group: { _id: "$type", doc: { $first: "$$ROOT" } } },
    { $replaceRoot: { newRoot: "$doc" } },
    { $sort: { type: 1 } },
  ]);
}
