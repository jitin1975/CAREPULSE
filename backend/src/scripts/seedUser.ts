import "dotenv/config";
import { connectDB } from "../config/db";
import User from "../models/User";
import mongoose from "mongoose";

async function ensureUser(fields: {
  name: string;
  email: string;
  password: string;
  role: "owner" | "doctor" | "patient";
  specialization?: string;
}) {
  const existing = await User.findOne({ email: fields.email });
  if (existing) {
    console.log(`User ${fields.email} already exists, skipping.`);
    return existing;
  }
  const user = await User.create(fields);
  console.log(`Created ${fields.role} user: ${fields.email} / ${fields.password}`);
  return user;
}

async function seed() {
  await connectDB();

  await ensureUser({
    name: "Owner",
    email: process.env.SEED_EMAIL as string,
    password: process.env.SEED_PASSWORD as string,
    role: "owner",
  });

  const doctor = await ensureUser({
    name: "Dr. Sample",
    email: "doctor@carepulse.com",
    password: "changeme123",
    role: "doctor",
    specialization: "General Medicine",
  });

  const patient = await ensureUser({
    name: "Sample Patient",
    email: "patient@carepulse.com",
    password: "changeme123",
    role: "patient",
  });

  if (!patient.assignedDoctor) {
    patient.assignedDoctor = doctor._id;
    await patient.save();
    console.log(`Assigned ${doctor.email} to ${patient.email}`);
  }

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
