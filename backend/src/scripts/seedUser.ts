import "dotenv/config";
import { connectDB } from "../config/db";
import User from "../modules/users/User";
import Organization from "../modules/organizations/Organization";
import Role from "../modules/organizations/Role";
import OrganizationMembership from "../modules/organizations/OrganizationMembership";
import AccessRequest from "../modules/access/AccessRequest";
import PatientConsent from "../modules/consent/PatientConsent";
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

async function seed() {
  await connectDB();

  // Local dev data only — reset unconditionally so stale documents from a previous run never linger.
  console.log("Resetting local dev data (users, organizations, roles, memberships, access requests, consents)...");
  await Promise.all([
    User.deleteMany({}),
    Organization.deleteMany({}),
    Role.deleteMany({}),
    OrganizationMembership.deleteMany({}),
    AccessRequest.deleteMany({}),
    PatientConsent.deleteMany({}),
  ]);

  // Only the platform owner is seeded. Everything else (hospitals, roles, memberships, other users)
  // is created through the real application APIs from here — see POST /api/organizations,
  // POST /api/organizations/:organizationId/roles, POST /api/organizations/:organizationId/members
  // (all owner-bootstrappable via requireOrgManage's isPlatformOwner bypass, even for a brand-new
  // org with zero members).
  await ensureUser({
    name: "Owner",
    email: process.env.SEED_EMAIL as string,
    password: process.env.SEED_PASSWORD as string,
    accountType: "doctor",
    isPlatformOwner: true,
  });

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
