import { Response } from "express";
import AccessRequest from "./AccessRequest";
import Organization from "../organizations/Organization";
import Role from "../organizations/Role";
import OrganizationMembership from "../organizations/OrganizationMembership";
import User from "../users/User";
import { AuthedRequest } from "../../shared/types/express";
import { hasPermission } from "../../shared/middleware/auth";

const SUPPORTED_REQUEST_TYPES = ["org_membership", "independent_doctor"];

export async function createAccessRequest(req: AuthedRequest, res: Response) {
  const { requestType, organizationId, requestedRoleId } = req.body ?? {};

  if (typeof requestType !== "string" || !SUPPORTED_REQUEST_TYPES.includes(requestType)) {
    return res.status(400).json({ message: `requestType must be one of: ${SUPPORTED_REQUEST_TYPES.join(", ")}` });
  }

  const requester = await User.findById(req.userId);
  if (!requester || requester.accountType !== "doctor") {
    return res.status(403).json({ message: "Only doctor accounts can request hospital or independent access" });
  }

  if (requestType === "org_membership") {
    if (typeof organizationId !== "string" || typeof requestedRoleId !== "string") {
      return res.status(400).json({ message: "organizationId and requestedRoleId are required" });
    }

    const org = await Organization.findOne({ _id: organizationId, status: "active", type: { $ne: "independent" } });
    if (!org) return res.status(404).json({ message: "Organization not found" });

    // never trust a role selection without confirming it actually belongs to this org and is active
    const role = await Role.findOne({ _id: requestedRoleId, organizationId, status: "active" });
    if (!role) {
      return res.status(400).json({ message: "Requested role is not valid for this organization" });
    }

    const existingMembership = await OrganizationMembership.findOne({
      userId: req.userId,
      organizationId,
      status: { $in: ["active", "pending"] },
    });
    if (existingMembership) {
      return res.status(409).json({ message: "You already have a membership or pending request for this organization" });
    }

    const request = await AccessRequest.create({
      requesterId: req.userId,
      requestType,
      organizationId,
      requestedRoleId,
      status: "pending",
    });
    return res.status(201).json(request);
  }

  // independent_doctor
  const independentOrg = await Organization.findOne({ type: "independent" });
  if (!independentOrg) {
    return res.status(500).json({ message: "Independent practitioners organization is not configured" });
  }

  const existingMembership = await OrganizationMembership.findOne({
    userId: req.userId,
    organizationId: independentOrg._id,
    status: { $in: ["active", "pending"] },
  });
  if (existingMembership) {
    return res.status(409).json({ message: "You already have a membership or pending request as an independent doctor" });
  }

  const request = await AccessRequest.create({
    requesterId: req.userId,
    requestType,
    status: "pending",
  });
  res.status(201).json(request);
}

export async function listAccessRequests(req: AuthedRequest, res: Response) {
  const { organizationId, status } = req.query;
  const statusFilter = typeof status === "string" ? status : "pending";

  if (typeof organizationId === "string") {
    const allowed = await hasPermission(req.userId as string, organizationId, "approve_access_requests");
    if (!allowed) return res.status(403).json({ message: "Forbidden" });

    const requests = await AccessRequest.find({
      requestType: "org_membership",
      organizationId,
      status: statusFilter,
    }).populate("requesterId", "name email").populate("requestedRoleId", "name");
    return res.json(requests);
  }

  const caller = await User.findById(req.userId).select("isPlatformOwner");
  if (!caller?.isPlatformOwner) return res.status(403).json({ message: "Forbidden" });

  const requests = await AccessRequest.find({
    requestType: "independent_doctor",
    status: statusFilter,
  }).populate("requesterId", "name email");
  res.json(requests);
}

async function authorizeReview(req: AuthedRequest, request: InstanceType<typeof AccessRequest>) {
  if (request.requestType === "org_membership") {
    if (!request.organizationId) return false;
    return hasPermission(req.userId as string, request.organizationId.toString(), "approve_access_requests");
  }
  if (request.requestType === "independent_doctor") {
    const caller = await User.findById(req.userId).select("isPlatformOwner");
    return !!caller?.isPlatformOwner;
  }
  return false;
}

export async function approveAccessRequest(req: AuthedRequest, res: Response) {
  const request = await AccessRequest.findById(req.params.id);
  if (!request) return res.status(404).json({ message: "Request not found" });
  if (request.status !== "pending") return res.status(400).json({ message: "Request already reviewed" });

  if (!(await authorizeReview(req, request))) {
    return res.status(403).json({ message: "Forbidden" });
  }

  const now = new Date();

  if (request.requestType === "org_membership") {
    // re-validate the role is still active and still belongs to this org before granting anything
    const role = await Role.findOne({
      _id: request.requestedRoleId,
      organizationId: request.organizationId,
      status: "active",
    });
    if (!role) {
      return res.status(400).json({ message: "Requested role is no longer valid" });
    }

    await OrganizationMembership.findOneAndUpdate(
      { userId: request.requesterId, organizationId: request.organizationId },
      {
        roleId: role._id,
        status: "active",
        approvedAt: now,
        approvedBy: req.userId,
      },
      { upsert: true }
    );
  } else {
    const independentOrg = await Organization.findOne({ type: "independent" });
    const defaultRole = independentOrg
      ? await Role.findOne({ organizationId: independentOrg._id, name: "Independent Doctor" })
      : null;
    if (!independentOrg || !defaultRole) {
      return res.status(500).json({ message: "Independent practitioners organization is not configured" });
    }

    await OrganizationMembership.findOneAndUpdate(
      { userId: request.requesterId, organizationId: independentOrg._id },
      {
        roleId: defaultRole._id,
        status: "active",
        approvedAt: now,
        approvedBy: req.userId,
      },
      { upsert: true }
    );
  }

  request.status = "approved";
  request.reviewedBy = req.userId as unknown as typeof request.reviewedBy;
  request.reviewedAt = now;
  await request.save();

  res.json(request);
}

export async function rejectAccessRequest(req: AuthedRequest, res: Response) {
  const request = await AccessRequest.findById(req.params.id);
  if (!request) return res.status(404).json({ message: "Request not found" });
  if (request.status !== "pending") return res.status(400).json({ message: "Request already reviewed" });

  if (!(await authorizeReview(req, request))) {
    return res.status(403).json({ message: "Forbidden" });
  }

  request.status = "rejected";
  request.reviewedBy = req.userId as unknown as typeof request.reviewedBy;
  request.reviewedAt = new Date();
  await request.save();

  res.json(request);
}
