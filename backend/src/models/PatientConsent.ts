import { Schema, model, InferSchemaType } from "mongoose";

const patientConsentSchema = new Schema(
  {
    patientId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    recipientType: { type: String, enum: ["user", "organization"], required: true },
    recipientId: { type: Schema.Types.ObjectId, required: true },
    scope: { type: Map, of: Boolean, default: {} },
    status: { type: String, enum: ["active", "revoked"], default: "active" },
    grantedAt: { type: Date, default: Date.now },
    revokedAt: { type: Date },
  },
  { timestamps: true }
);

export type PatientConsent = InferSchemaType<typeof patientConsentSchema>;
export default model("PatientConsent", patientConsentSchema);
