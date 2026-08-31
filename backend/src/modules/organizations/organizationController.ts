import { Response } from "express";
import Organization from "./Organization";
import OrganizationMembership from "./OrganizationMembership";
import PatientConsent from "../consent/PatientConsent";
import { AuthedRequest } from "../../shared/types/express";

const ORG_TYPES = ["hospital", "pharmacy", "independent", "other"];

// A member counts as clinical ("doctor") for the overview split if their current role grants any
// patient-data permission — derived from the role's own permission map, never a hardcoded role name,
// since role names/permissions are hospital-defined and mutable.
const CLINICAL_PERMISSION_KEYS = ["view_patient", "view_vitals", "view_labs", "view_ecg", "edit_clinical_data"];

export async function createOrganization(req: AuthedRequest, res: Response) {
  const { name, type, contactEmail } = req.body ?? {};

  if (typeof name !== "string" || name.trim().length < 2) {
    return res.status(400).json({ message: "Organization name is required" });
  }
  if (typeof type !== "string" || !ORG_TYPES.includes(type)) {
    return res.status(400).json({ message: `Type must be one of: ${ORG_TYPES.join(", ")}` });
  }

  const org = await Organization.create({
    name: name.trim(),
    type,
    contactEmail: typeof contactEmail === "string" ? contactEmail.toLowerCase().trim() : undefined,
    createdBy: req.userId,
  });

  res.status(201).json(org);
}

export async function listOrganizations(req: AuthedRequest, res: Response) {
  const { type, status } = req.query;
  const filter: Record<string, unknown> = {};
  // default stays "active only" for existing callers (e.g. the doctor hospital/role picker during
  // registration must never surface a disabled hospital); status=all opts into seeing everything,
  // which the owner's organization list needs.
  if (status !== "all") filter.status = status === undefined ? "active" : status;
  if (typeof type === "string" && ORG_TYPES.includes(type)) filter.type = type;

  const orgs = await Organization.find(filter).select("name type status contactEmail createdAt");
  res.json(orgs);
}

export async function getOrganization(req: AuthedRequest, res: Response) {
  const org = await Organization.findById(req.params.organizationId).select(
    "name type status contactEmail createdBy createdAt"
  );
  if (!org) return res.status(404).json({ message: "Organization not found" });
  res.json(org);
}

// Platform-level action, not an org-management one — activating/disabling an organization is the
// Platform Owner's authority (provisioning/deprovisioning a customer), not something an org's own
// Management should be able to do to itself. Guarded by requirePlatformOwner at the route level.
export async function updateOrganization(req: AuthedRequest, res: Response) {
  const { status } = req.body ?? {};
  if (status !== "active" && status !== "disabled") {
    return res.status(400).json({ message: "status must be 'active' or 'disabled'" });
  }

  const org = await Organization.findByIdAndUpdate(
    req.params.organizationId,
    { status },
    { new: true }
  ).select("name type status contactEmail createdAt");
  if (!org) return res.status(404).json({ message: "Organization not found" });
  res.json(org);
}

// Org-management action (not platform-level) — a hospital's own administration edits its own name/
// contact info. Deliberately a separate endpoint from updateOrganization above rather than folding
// this into it: that one is platform-owner-only for the status field, and mixing two different
// authorization levels behind one route/body would make the guard harder to audit at a glance.
export async function updateOrganizationInfo(req: AuthedRequest, res: Response) {
  const { name, contactEmail } = req.body ?? {};

  const update: Record<string, unknown> = {};
  if (typeof name === "string" && name.trim().length >= 2) update.name = name.trim();
  if (typeof contactEmail === "string") update.contactEmail = contactEmail.toLowerCase().trim();

  if (Object.keys(update).length === 0) {
    return res.status(400).json({ message: "name or contactEmail is required" });
  }

  const org = await Organization.findByIdAndUpdate(req.params.organizationId, update, {
    new: true,
  }).select("name type status contactEmail createdAt");
  if (!org) return res.status(404).json({ message: "Organization not found" });
  res.json(org);
}

// Org-scoped statistics for a hospital's own administration dashboard. Everything here is derived
// from OrganizationMembership + PatientConsent, never from any direct patient/hospital assignment
// field — there isn't one, by design, since patient data access always routes through consent.
export async function getOrganizationOverview(req: AuthedRequest, res: Response) {
  const { organizationId } = req.params;

  const activeMemberships = await OrganizationMembership.find({ organizationId, status: "active" })
    .populate("userId", "accountStatus")
    .populate("roleId", "permissions");

  const totalStaff = activeMemberships.length;

  const activeUsers = activeMemberships.filter((m) => {
    const user = m.userId as unknown as { accountStatus?: string } | null;
    return user?.accountStatus === "active";
  }).length;

  const totalDoctors = activeMemberships.filter((m) => {
    const role = m.roleId as unknown as { permissions?: Map<string, boolean> } | null;
    return role?.permissions && CLINICAL_PERMISSION_KEYS.some((key) => role.permissions?.get(key));
  }).length;

  // userId is populated above (for the accountStatus check), so pull the id back out of it
  const memberUserIds = activeMemberships.map((m) => (m.userId as unknown as { _id: unknown })._id);
  const totalPatients = (
    await PatientConsent.distinct("patientId", {
      recipientType: "user",
      recipientId: { $in: memberUserIds },
      status: "active",
    })
  ).length;

  res.json({ totalPatients, totalDoctors, totalStaff, activeUsers });
}
