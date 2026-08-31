import { Schema, model, InferSchemaType } from "mongoose";

const organizationMembershipSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    organizationId: { type: Schema.Types.ObjectId, ref: "Organization", required: true },
    roleId: { type: Schema.Types.ObjectId, ref: "Role" },
    status: {
      type: String,
      enum: ["pending", "active", "rejected", "revoked"],
      default: "pending",
    },
    permissionsOverride: { type: Map, of: Boolean },
    requestedAt: { type: Date, default: Date.now },
    approvedAt: { type: Date },
    approvedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

organizationMembershipSchema.index({ userId: 1, organizationId: 1 }, { unique: true });

export type OrganizationMembership = InferSchemaType<typeof organizationMembershipSchema>;
export default model("OrganizationMembership", organizationMembershipSchema);
