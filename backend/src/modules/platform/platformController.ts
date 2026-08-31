import { Response } from "express";
import User from "../users/User";
import Organization from "../organizations/Organization";
import OrganizationMembership from "../organizations/OrganizationMembership";
import { AuthedRequest } from "../../shared/types/express";

// Platform-level statistics and user administration. Every handler here is mounted behind
// requirePlatformOwner at the route level — this is the Owner's own administrative surface, entirely
// separate from any organization's internals (no organizationId appears anywhere in this module).
export async function getOverview(_req: AuthedRequest, res: Response) {
  const [totalOrganizations, activeHospitals, totalPatients, activeUsers, independentOrgIds] =
    await Promise.all([
      Organization.countDocuments({}),
      Organization.countDocuments({ type: "hospital", status: "active" }),
      User.countDocuments({ accountType: "patient" }),
      User.countDocuments({ accountStatus: "active" }),
      Organization.find({ type: "independent" }).distinct("_id"),
    ]);

  // "Independent doctors" counts individual practitioners with an active membership in the
  // independent-practice pool, not the (usually singleton) independent-type organization itself.
  const independentDoctors = await OrganizationMembership.countDocuments({
    organizationId: { $in: independentOrgIds },
    status: "active",
  });

  res.json({ totalOrganizations, activeHospitals, independentDoctors, totalPatients, activeUsers });
}

export async function listPlatformUsers(req: AuthedRequest, res: Response) {
  const { accountType } = req.query;
  const filter: Record<string, unknown> = {};
  if (accountType === "patient" || accountType === "doctor") filter.accountType = accountType;

  const users = await User.find(filter)
    .select("name email accountType isPlatformOwner accountStatus createdAt")
    .sort({ createdAt: -1 })
    .limit(200);
  res.json(users);
}

// Grants or revokes platform-owner authority on another account. Deliberately separate from any
// OrganizationMembership — the platform owner flag is global and unrelated to any org, matching
// "keep Platform Owner separate from organization-level roles."
export async function setOwnerAccess(req: AuthedRequest, res: Response) {
  const { userId } = req.params;
  const { isPlatformOwner } = req.body ?? {};

  if (typeof isPlatformOwner !== "boolean") {
    return res.status(400).json({ message: "isPlatformOwner must be a boolean" });
  }
  if (userId === req.userId) {
    return res.status(400).json({ message: "Cannot change your own platform owner access" });
  }

  const target = await User.findById(userId).select("accountType");
  if (!target) return res.status(404).json({ message: "User not found" });
  if (isPlatformOwner && target.accountType !== "doctor") {
    return res.status(400).json({ message: "Only doctor accounts can hold platform owner access" });
  }

  const user = await User.findByIdAndUpdate(userId, { isPlatformOwner }, { new: true }).select(
    "name email accountType isPlatformOwner accountStatus createdAt"
  );
  res.json(user);
}
