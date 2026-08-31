import { Schema, model } from "mongoose";

const pendingRegistrationSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    otpHash: { type: String, required: true },
    otpExpiresAt: { type: Date, required: true },
    verified: { type: Boolean, default: false },
    attempts: { type: Number, default: 0 },
    resendCount: { type: Number, default: 0 },
    windowStartAt: { type: Date, default: Date.now },
    lastSentAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// abandoned registrations clean themselves up a day after creation
pendingRegistrationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 });

export default model("PendingRegistration", pendingRegistrationSchema);
