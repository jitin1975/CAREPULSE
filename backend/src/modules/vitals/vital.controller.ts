import { Response } from "express";
import User from "../users/User";
import { AuthedRequest } from "../../shared/types/express";
import {
  validateVitalInput,
  recordVital as recordVitalService,
  canViewPatientVitals,
  listPatientVitals as listPatientVitalsService,
  latestPatientVitals as latestPatientVitalsService,
} from "./vital.service";

export async function createVital(req: AuthedRequest, res: Response) {
  const patient = await User.findById(req.userId).select("accountType");
  if (patient?.accountType !== "patient") {
    return res.status(403).json({ message: "Only patient accounts can record their own vitals" });
  }

  const result = validateVitalInput(req.body ?? {});
  if (!result.ok) {
    return res.status(400).json({ message: result.message });
  }

  const vital = await recordVitalService(req.userId as string, result);
  res.status(201).json(vital);
}

export async function listVitals(req: AuthedRequest, res: Response) {
  const patientId = req.params.patientId as string;

  const allowed = await canViewPatientVitals(req.userId as string, patientId);
  if (!allowed) return res.status(403).json({ message: "Forbidden" });

  const { type, limit } = req.query;
  const vitals = await listPatientVitalsService(patientId, {
    type: typeof type === "string" ? type : undefined,
    limit: typeof limit === "string" ? Number(limit) : undefined,
  });
  res.json(vitals);
}

export async function latestVitals(req: AuthedRequest, res: Response) {
  const patientId = req.params.patientId as string;

  const allowed = await canViewPatientVitals(req.userId as string, patientId);
  if (!allowed) return res.status(403).json({ message: "Forbidden" });

  const vitals = await latestPatientVitalsService(patientId);
  res.json(vitals);
}
