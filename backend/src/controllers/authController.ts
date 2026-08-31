import { Response } from "express";
import jwt from "jsonwebtoken";
import User from "../models/User";
import PendingRegistration from "../models/PendingRegistration";
import { AuthedRequest } from "../middleware/auth";
import { sendOtpEmail } from "../services/emailService";
import {
  generateOtp,
  hashOtp,
  compareOtp,
  OTP_EXPIRY_MINUTES,
  MAX_OTP_ATTEMPTS,
  RESEND_COOLDOWN_SECONDS,
  MAX_RESENDS_PER_WINDOW,
  RESEND_WINDOW_MINUTES,
} from "../utils/otp";

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN_LENGTH = 8;

export async function startRegistration(req: AuthedRequest, res: Response) {
  const { name, email } = req.body ?? {};

  if (typeof name !== "string" || name.trim().length < 2) {
    return res.status(400).json({ message: "Name must be at least 2 characters" });
  }
  if (typeof email !== "string" || !EMAIL_REGEX.test(email)) {
    return res.status(400).json({ message: "A valid email is required" });
  }

  const normalizedEmail = email.toLowerCase().trim();

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    return res.status(409).json({ message: "An account with this email already exists" });
  }

  const existingPending = await PendingRegistration.findOne({ email: normalizedEmail });
  if (existingPending) {
    const secondsSinceLastSend = (Date.now() - existingPending.lastSentAt.getTime()) / 1000;
    if (secondsSinceLastSend < RESEND_COOLDOWN_SECONDS) {
      return res.status(429).json({
        message: `Please wait ${Math.ceil(
          RESEND_COOLDOWN_SECONDS - secondsSinceLastSend
        )}s before requesting another code`,
      });
    }
  }

  const otp = generateOtp();
  const otpHash = await hashOtp(otp);
  const now = new Date();

  // send first: only persist the OTP (and start the resend cooldown) once it has actually gone out
  await sendOtpEmail({ email: normalizedEmail, name: name.trim() }, otp);

  await PendingRegistration.findOneAndUpdate(
    { email: normalizedEmail },
    {
      $set: {
        name: name.trim(),
        otpHash,
        otpExpiresAt: new Date(now.getTime() + OTP_EXPIRY_MINUTES * 60 * 1000),
        verified: false,
        attempts: 0,
        lastSentAt: now,
      },
      $setOnInsert: { email: normalizedEmail, resendCount: 0, windowStartAt: now },
    },
    { upsert: true, new: true }
  );

  res.json({ message: "Verification code sent" });
}

export async function resendOtp(req: AuthedRequest, res: Response) {
  const { email } = req.body ?? {};
  if (typeof email !== "string" || !EMAIL_REGEX.test(email)) {
    return res.status(400).json({ message: "A valid email is required" });
  }
  const normalizedEmail = email.toLowerCase().trim();

  const pending = await PendingRegistration.findOne({ email: normalizedEmail });
  if (!pending) {
    return res.status(404).json({ message: "No pending registration found for this email" });
  }
  if (pending.verified) {
    return res.status(400).json({ message: "Email already verified, continue to set your password" });
  }

  const now = new Date();
  const secondsSinceLastSend = (now.getTime() - pending.lastSentAt.getTime()) / 1000;
  if (secondsSinceLastSend < RESEND_COOLDOWN_SECONDS) {
    return res.status(429).json({
      message: `Please wait ${Math.ceil(RESEND_COOLDOWN_SECONDS - secondsSinceLastSend)}s before requesting another code`,
    });
  }

  const windowExpired = now.getTime() - pending.windowStartAt.getTime() > RESEND_WINDOW_MINUTES * 60 * 1000;
  const nextResendCount = windowExpired ? 1 : pending.resendCount + 1;

  if (!windowExpired && nextResendCount > MAX_RESENDS_PER_WINDOW) {
    return res.status(429).json({ message: "Too many resend attempts. Please try again later." });
  }

  const otp = generateOtp();
  const otpHash = await hashOtp(otp);

  // send first: only persist the new OTP (and start the cooldown) once it has actually gone out
  await sendOtpEmail({ email: pending.email, name: pending.name }, otp);

  pending.otpHash = otpHash;
  pending.otpExpiresAt = new Date(now.getTime() + OTP_EXPIRY_MINUTES * 60 * 1000);
  pending.attempts = 0;
  pending.lastSentAt = now;
  pending.resendCount = nextResendCount;
  if (windowExpired) pending.windowStartAt = now;
  await pending.save();

  res.json({ message: "Verification code resent" });
}

export async function verifyOtp(req: AuthedRequest, res: Response) {
  const { email, otp } = req.body ?? {};
  if (typeof email !== "string" || !EMAIL_REGEX.test(email)) {
    return res.status(400).json({ message: "A valid email is required" });
  }
  if (typeof otp !== "string" || !/^\d{6}$/.test(otp)) {
    return res.status(400).json({ message: "A valid 6-digit code is required" });
  }
  const normalizedEmail = email.toLowerCase().trim();

  const pending = await PendingRegistration.findOne({ email: normalizedEmail });
  if (!pending) {
    return res.status(404).json({ message: "No pending registration found for this email" });
  }

  if (pending.otpExpiresAt.getTime() < Date.now()) {
    return res.status(400).json({ message: "Code expired, please request a new one" });
  }

  if (pending.attempts >= MAX_OTP_ATTEMPTS) {
    return res.status(429).json({ message: "Too many incorrect attempts. Please request a new code." });
  }

  const isValid = await compareOtp(otp, pending.otpHash);
  if (!isValid) {
    pending.attempts += 1;
    await pending.save();
    return res.status(400).json({ message: "Incorrect code" });
  }

  pending.verified = true;
  pending.attempts = 0;
  await pending.save();

  res.json({ message: "Email verified" });
}

const ACCOUNT_TYPES = ["patient", "doctor"];

export async function completeRegistration(req: AuthedRequest, res: Response) {
  const { email, password, confirmPassword, accountType } = req.body ?? {};
  if (typeof email !== "string" || !EMAIL_REGEX.test(email)) {
    return res.status(400).json({ message: "A valid email is required" });
  }
  if (typeof accountType !== "string" || !ACCOUNT_TYPES.includes(accountType)) {
    return res.status(400).json({ message: `accountType must be one of: ${ACCOUNT_TYPES.join(", ")}` });
  }
  if (typeof password !== "string" || password.length < PASSWORD_MIN_LENGTH) {
    return res.status(400).json({ message: `Password must be at least ${PASSWORD_MIN_LENGTH} characters` });
  }
  if (password !== confirmPassword) {
    return res.status(400).json({ message: "Passwords do not match" });
  }
  const normalizedEmail = email.toLowerCase().trim();

  const pending = await PendingRegistration.findOne({ email: normalizedEmail });
  if (!pending || !pending.verified) {
    return res.status(400).json({ message: "Please verify your email before setting a password" });
  }

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    await pending.deleteOne();
    return res.status(409).json({ message: "An account with this email already exists" });
  }

  const user = await User.create({ name: pending.name, email: normalizedEmail, password, accountType });
  await pending.deleteOne();

  res.status(201).json({ message: "Registration complete", id: user._id, accountType: user.accountType });
}

export async function login(req: AuthedRequest, res: Response) {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) return res.status(401).json({ message: "Invalid credentials" });

  const valid = await (user as any).comparePassword(password);
  if (!valid) return res.status(401).json({ message: "Invalid credentials" });

  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET as string, { expiresIn: "7d" });

  res.cookie("token", token, COOKIE_OPTIONS);
  res.json({ id: user._id, name: user.name, email: user.email, accountType: user.accountType });
}

export async function me(req: AuthedRequest, res: Response) {
  const user = await User.findById(req.userId).select("-password");
  if (!user) return res.status(404).json({ message: "User not found" });
  res.json(user);
}

export function logout(_req: AuthedRequest, res: Response) {
  res.clearCookie("token", COOKIE_OPTIONS);
  res.json({ message: "Logged out" });
}
