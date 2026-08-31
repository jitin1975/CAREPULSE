import { Response } from "express";
import Role from "../models/Role";
import { AuthedRequest } from "../middleware/auth";

export async function createRole(req: AuthedRequest, res: Response) {
  const { organizationId } = req.params;
  const { name, permissions } = req.body ?? {};

  if (typeof name !== "string" || name.trim().length < 2) {
    return res.status(400).json({ message: "Role name is required" });
  }

  const existing = await Role.findOne({ organizationId, name: name.trim() });
  if (existing) {
    return res.status(409).json({ message: "A role with this name already exists for this organization" });
  }

  const role = await Role.create({
    organizationId,
    name: name.trim(),
    permissions: permissions && typeof permissions === "object" ? permissions : {},
  });

  res.status(201).json(role);
}

export async function updateRole(req: AuthedRequest, res: Response) {
  const { organizationId, roleId } = req.params;
  const { name, permissions, status } = req.body ?? {};

  const update: Record<string, unknown> = {};
  if (typeof name === "string" && name.trim().length >= 2) update.name = name.trim();
  if (permissions && typeof permissions === "object") update.permissions = permissions;
  if (status === "active" || status === "disabled") update.status = status;

  const role = await Role.findOneAndUpdate({ _id: roleId, organizationId }, update, { new: true });
  if (!role) return res.status(404).json({ message: "Role not found" });

  res.json(role);
}

export async function listRoles(req: AuthedRequest, res: Response) {
  const { organizationId } = req.params;
  const { status } = req.query;
  const filter: Record<string, unknown> = {
    organizationId,
    status: status === undefined ? "active" : status,
  };

  const roles = await Role.find(filter).select("name permissions status");
  res.json(roles);
}
