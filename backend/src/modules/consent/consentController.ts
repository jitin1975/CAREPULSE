import { Response } from "express";
import PatientConsent from "./PatientConsent";
import User from "../users/User";
import { AuthedRequest } from "../../shared/types/express";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Fixed default scope for this milestone — stored as a Map on the model so a per-permission picker
// can be added later without a schema change. Single source of truth: import this, don't re-derive it.
export const DEFAULT_CONSENT_SCOPE = { view_patient: true, view_vitals: true } as const;

export async function createConsent(req: AuthedRequest, res: Response) {
  const patient = await User.findById(req.userId).select("accountType");
  if (patient?.accountType !== "patient") {
    return res.status(403).json({ message: "Only patient accounts can grant consent" });
  }

  const { recipientEmail } = req.body ?? {};
  if (typeof recipientEmail !== "string" || !EMAIL_REGEX.test(recipientEmail)) {
    return res.status(400).json({ message: "A valid recipient email is required" });
  }

  const doctor = await User.findOne({ email: recipientEmail.toLowerCase().trim() });
  if (!doctor || doctor.accountType !== "doctor" || doctor.accountStatus !== "active") {
    return res.status(404).json({ message: "No active doctor found with this email" });
  }

  const existing = await PatientConsent.findOne({
    patientId: req.userId,
    recipientType: "user",
    recipientId: doctor._id,
    status: "active",
  });
  if (existing) {
    return res.status(409).json({ message: "You have already shared access with this doctor" });
  }

  const consent = await PatientConsent.create({
    patientId: req.userId,
    recipientType: "user",
    recipientId: doctor._id,
    scope: DEFAULT_CONSENT_SCOPE,
    status: "active",
  });
  // recipientId has no schema `ref` (it can point at either a User or an Organization) — for this
  // milestone every consent's recipientType is "user", so populate against that model explicitly.
  await consent.populate({ path: "recipientId", select: "name email", model: "User" });

  res.status(201).json(consent);
}

export async function listConsent(req: AuthedRequest, res: Response) {
  const patient = await User.findById(req.userId).select("accountType");
  if (patient?.accountType !== "patient") {
    return res.status(403).json({ message: "Only patient accounts can view their consent grants" });
  }

  const consents = await PatientConsent.find({ patientId: req.userId }).populate({
    path: "recipientId",
    select: "name email",
    model: "User",
  });
  res.json(consents);
}

export async function revokeConsent(req: AuthedRequest, res: Response) {
  const consent = await PatientConsent.findById(req.params.id);
  if (!consent || consent.patientId.toString() !== req.userId) {
    return res.status(404).json({ message: "Consent grant not found" });
  }
  if (consent.status === "revoked") {
    return res.status(400).json({ message: "This consent grant is already revoked" });
  }

  consent.status = "revoked";
  consent.revokedAt = new Date();
  await consent.save();

  res.json(consent);
}
