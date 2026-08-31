import { Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { AuthedRequest } from "../types/express";
import User from "../../modules/users/User";
import Role from "../../modules/organizations/Role";
import OrganizationMembership from "../../modules/organizations/OrganizationMembership";

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const token = req.cookies?.token;
  if (!token) return res.status(401).json({ message: "Not authenticated" });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET as string) as { id: string };
    req.userId = payload.id;
    next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

export async function requirePlatformOwner(req: AuthedRequest, res: Response, next: NextFunction) {
  const user = await User.findById(req.userId).select("isPlatformOwner");
  if (!user?.isPlatformOwner) {
    return res.status(403).json({ message: "Forbidden" });
  }
  next();
}

// Permissions are always re-checked against current DB state here, never trusted from the JWT,
// since Hospital Management can change roles/permissions at any time.
export async function hasPermission(
  userId: string,
  organizationId: string,
  permissionKey: string
): Promise<boolean> {
  const membership = await OrganizationMembership.findOne({
    userId,
    organizationId,
    status: "active",
  });
  if (!membership) return false;

  const override = membership.permissionsOverride?.get(permissionKey);
  if (override !== undefined) return override;

  const role = membership.roleId ? await Role.findById(membership.roleId) : null;
  return !!(role && role.status === "active" && role.permissions?.get(permissionKey));
}

// A brand-new organization has zero members, so nobody could ever pass a plain requirePermission
// check to seat its first role or its first member — not even the platform owner who just created it.
// This layers a platform-level bypass (User.isPlatformOwner, a global flag unrelated to any org) on
// top of the org-scoped hasPermission check, without ever folding platform authority into org
// authority: the platform owner is never inserted as an OrganizationMembership row to get this, so
// they never show up in any org's member list.
export function requireOrgManage(permissionKey: string) {
  return async (req: AuthedRequest, res: Response, next: NextFunction) => {
    const organizationId = req.params.organizationId;
    if (typeof organizationId !== "string") {
      return res.status(400).json({ message: "organizationId is required" });
    }

    const user = await User.findById(req.userId).select("isPlatformOwner");
    if (user?.isPlatformOwner) return next();

    const allowed = await hasPermission(req.userId as string, organizationId, permissionKey);
    if (!allowed) return res.status(403).json({ message: "Forbidden" });

    next();
  };
}
