import "dotenv/config";
import { connectDB } from "../config/db";
import User from "../models/User";
import Organization from "../models/Organization";
import Role from "../models/Role";
import OrganizationMembership from "../models/OrganizationMembership";
import mongoose from "mongoose";

async function ensureUser(fields: {
  name: string;
  email: string;
  password: string;
  accountType: "patient" | "doctor";
  isPlatformOwner?: boolean;
}) {
  const existing = await User.findOne({ email: fields.email });
  if (existing) {
    console.log(`User ${fields.email} already exists, skipping.`);
    return existing;
  }
  const user = await User.create(fields);
  console.log(`Created ${fields.accountType} user: ${fields.email} / ${fields.password}`);
  return user;
}

async function ensureOrganization(fields: {
  name: string;
  type: "hospital" | "pharmacy" | "independent" | "other";
  contactEmail?: string;
  createdBy: mongoose.Types.ObjectId;
}) {
  const existing = await Organization.findOne({ name: fields.name });
  if (existing) return existing;
  const org = await Organization.create(fields);
  console.log(`Created organization: ${fields.name} (${fields.type})`);
  return org;
}

async function ensureRole(fields: {
  organizationId: mongoose.Types.ObjectId;
  name: string;
  permissions: Record<string, boolean>;
}) {
  const existing = await Role.findOne({ organizationId: fields.organizationId, name: fields.name });
  if (existing) return existing;
  const role = await Role.create(fields);
  console.log(`Created role: ${fields.name}`);
  return role;
}

async function ensureMembership(fields: {
  userId: mongoose.Types.ObjectId;
  organizationId: mongoose.Types.ObjectId;
  roleId: mongoose.Types.ObjectId;
  approvedBy: mongoose.Types.ObjectId;
}) {
  const existing = await OrganizationMembership.findOne({
    userId: fields.userId,
    organizationId: fields.organizationId,
  });
  if (existing) return existing;
  const membership = await OrganizationMembership.create({
    ...fields,
    status: "active",
    approvedAt: new Date(),
  });
  console.log(`Created active membership for user in organization`);
  return membership;
}

async function seed() {
  await connectDB();

  const owner = await ensureUser({
    name: "Owner",
    email: process.env.SEED_EMAIL as string,
    password: process.env.SEED_PASSWORD as string,
    accountType: "doctor",
    isPlatformOwner: true,
  });

  // singleton independent-practitioners organization
  const independentOrg = await ensureOrganization({
    name: "Independent Practitioners",
    type: "independent",
    createdBy: owner._id,
  });
  await ensureRole({
    organizationId: independentOrg._id,
    name: "Independent Doctor",
    permissions: { view_patient: true, view_vitals: true, edit_clinical_data: true },
  });

  // demo hospital with a management role + a couple of clinical roles
  const hospital = await ensureOrganization({
    name: "Hospital A",
    type: "hospital",
    contactEmail: "admin@hospitala.com",
    createdBy: owner._id,
  });

  const managementRole = await ensureRole({
    organizationId: hospital._id,
    name: "Management",
    permissions: {
      manage_users: true,
      manage_roles: true,
      manage_permissions: true,
      approve_access_requests: true,
      manage_access: true,
    },
  });

  await ensureRole({
    organizationId: hospital._id,
    name: "Doctor",
    permissions: { view_patient: true, view_vitals: true, view_labs: true, edit_clinical_data: true },
  });

  await ensureRole({
    organizationId: hospital._id,
    name: "ECG Technician",
    permissions: { view_patient: true, view_ecg: true, view_vitals: true },
  });

  // bootstrap a management user for the demo hospital so approve/reject flows are testable
  const manager = await ensureUser({
    name: "Hospital A Admin",
    email: "manager@hospitala.com",
    password: "changeme123",
    accountType: "doctor",
  });
  await ensureMembership({
    userId: manager._id,
    organizationId: hospital._id,
    roleId: managementRole._id,
    approvedBy: owner._id,
  });

  await ensureUser({
    name: "Sample Patient",
    email: "patient@carepulse.com",
    password: "changeme123",
    accountType: "patient",
  });

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
