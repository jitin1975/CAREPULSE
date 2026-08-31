import { Response } from "express";
import User from "../models/User";
import { AuthedRequest } from "../middleware/auth";

export async function listPatients(req: AuthedRequest, res: Response) {
  const filter =
    req.role === "doctor" ? { role: "patient", assignedDoctor: req.userId } : { role: "patient" };

  const patients = await User.find(filter)
    .select("-password")
    .populate("assignedDoctor", "name email specialization");
  res.json(patients);
}

export async function listDoctors(_req: AuthedRequest, res: Response) {
  const doctors = await User.find({ role: "doctor" }).select("name email specialization");
  res.json(doctors);
}

export async function assignDoctor(req: AuthedRequest, res: Response) {
  const { doctorId } = req.body;
  if (!doctorId) return res.status(400).json({ message: "doctorId is required" });

  const doctor = await User.findOne({ _id: doctorId, role: "doctor" });
  if (!doctor) return res.status(404).json({ message: "Doctor not found" });

  const patient = await User.findOneAndUpdate(
    { _id: req.params.id, role: "patient" },
    { assignedDoctor: doctorId },
    { new: true }
  )
    .select("-password")
    .populate("assignedDoctor", "name email specialization");

  if (!patient) return res.status(404).json({ message: "Patient not found" });
  res.json(patient);
}
