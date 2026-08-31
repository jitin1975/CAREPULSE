import { Schema, model, InferSchemaType } from "mongoose";

const accessRequestSchema = new Schema(
  {
    requesterId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    requestType: {
      type: String,
      enum: ["org_membership", "independent_doctor", "patient_share", "doctor_patient_access"],
      required: true,
    },
    organizationId: { type: Schema.Types.ObjectId, ref: "Organization" },
    targetUserId: { type: Schema.Types.ObjectId, ref: "User" },
    requestedRoleId: { type: Schema.Types.ObjectId, ref: "Role" },
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
    reviewedAt: { type: Date },
  },
  { timestamps: true }
);

export type AccessRequest = InferSchemaType<typeof accessRequestSchema>;
export default model("AccessRequest", accessRequestSchema);
