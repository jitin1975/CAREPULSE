import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import User from "../models/User";
import Role from "../models/Role";
import OrganizationMembership from "../models/OrganizationMembership";

export interface AuthedRequest extends Request {
  userId?: string;
}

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

export function requirePermission(permissionKey: string) {
  return async (req: AuthedRequest, res: Response, next: NextFunction) => {
    const organizationId = req.params.organizationId;
    if (typeof organizationId !== "string") {
      return res.status(400).json({ message: "organizationId is required" });
    }

    const allowed = await hasPermission(req.userId as string, organizationId, permissionKey);
    if (!allowed) return res.status(403).json({ message: "Forbidden" });

    next();
  };
}
