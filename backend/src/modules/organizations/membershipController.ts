import { Response } from "express";
import OrganizationMembership from "./OrganizationMembership";
import Role from "./Role";
import User from "../users/User";
import { AuthedRequest } from "../../shared/types/express";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Same permission set that already gates every admin-level action in this module (member/role
// management) — "administers this org" means holding at least one of these, derived from the role's
// own permission map, never a hardcoded role name.
const ADMIN_PERMISSION_KEYS = ["manage_users", "manage_roles", "approve_access_requests"];

// Which organization(s) the current user administers — powers the hospital-administration dashboard's
// org selection without requiring the frontend to already know an organizationId.
export async function listMyOrganizations(req: AuthedRequest, res: Response) {
  const memberships = await OrganizationMembership.find({ userId: req.userId, status: "active" })
    .populate("organizationId", "name type status contactEmail")
    .populate("roleId", "name permissions");

  const administered = memberships
    .filter((m) => {
      const role = m.roleId as unknown as { permissions?: Map<string, boolean> } | null;
      return role?.permissions && ADMIN_PERMISSION_KEYS.some((key) => role.permissions?.get(key));
    })
    .map((m) => ({
      membershipId: m._id,
      organization: m.organizationId,
      role: m.roleId,
    }));

  res.json(administered);
}

// Seats or reassigns a member in one org-scoped step. Guarded by requireOrgManage("manage_users"),
// which the platform owner passes even for an org with zero existing members — this is the real,
// general-purpose way a hospital's first Management user gets seated, not just the seed script.
export async function addOrUpdateMember(req: AuthedRequest, res: Response) {
  const { organizationId } = req.params;
  const { email, roleId } = req.body ?? {};

  if (typeof email !== "string" || !EMAIL_REGEX.test(email)) {
    return res.status(400).json({ message: "A valid email is required" });
  }
  if (typeof roleId !== "string") {
    return res.status(400).json({ message: "roleId is required" });
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (!user) return res.status(404).json({ message: "No user found with this email" });

  // never trust a role selection without confirming it actually belongs to this org and is active
  const role = await Role.findOne({ _id: roleId, organizationId, status: "active" });
  if (!role) {
    return res.status(400).json({ message: "Requested role is not valid for this organization" });
  }

  const membership = await OrganizationMembership.findOneAndUpdate(
    { userId: user._id, organizationId },
    {
      roleId: role._id,
      status: "active",
      approvedAt: new Date(),
      approvedBy: req.userId,
    },
    { upsert: true, new: true }
  )
    .populate("userId", "name email")
    .populate("roleId", "name");

  res.json(membership);
}

export async function listMembers(req: AuthedRequest, res: Response) {
  const { organizationId } = req.params;
  const { status } = req.query;
  const filter: Record<string, unknown> = { organizationId };
  if (typeof status === "string") filter.status = status;

  const members = await OrganizationMembership.find(filter)
    .populate("userId", "name email accountType")
    .populate("roleId", "name");
  res.json(members);
}

export async function updateMember(req: AuthedRequest, res: Response) {
  const { organizationId, membershipId } = req.params;
  const { roleId, status } = req.body ?? {};

  if (roleId === undefined && status === undefined) {
    return res.status(400).json({ message: "roleId or status is required" });
  }

  const update: Record<string, unknown> = {};

  if (roleId !== undefined) {
    if (typeof roleId !== "string") return res.status(400).json({ message: "roleId must be a string" });
    const role = await Role.findOne({ _id: roleId, organizationId, status: "active" });
    if (!role) {
      return res.status(400).json({ message: "Requested role is not valid for this organization" });
    }
    update.roleId = role._id;
  }

  if (status !== undefined) {
    if (status !== "active" && status !== "revoked") {
      return res.status(400).json({ message: "status must be 'active' or 'revoked'" });
    }
    update.status = status;
  }

  const membership = await OrganizationMembership.findOneAndUpdate(
    { _id: membershipId, organizationId },
    update,
    { new: true }
  )
    .populate("userId", "name email")
    .populate("roleId", "name");

  if (!membership) return res.status(404).json({ message: "Membership not found" });
  res.json(membership);
}
