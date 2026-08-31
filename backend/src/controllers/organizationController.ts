import { Response } from "express";
import Organization from "../models/Organization";
import { AuthedRequest } from "../middleware/auth";

const ORG_TYPES = ["hospital", "pharmacy", "independent", "other"];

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
  const filter: Record<string, unknown> = { status: status === undefined ? "active" : status };
  if (typeof type === "string" && ORG_TYPES.includes(type)) filter.type = type;

  const orgs = await Organization.find(filter).select("name type status contactEmail");
  res.json(orgs);
}
