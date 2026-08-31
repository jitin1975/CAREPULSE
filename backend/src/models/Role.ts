import { Schema, model, InferSchemaType } from "mongoose";

const roleSchema = new Schema(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: "Organization", required: true },
    name: { type: String, required: true, trim: true },
    permissions: { type: Map, of: Boolean, default: {} },
    status: { type: String, enum: ["active", "disabled"], default: "active" },
  },
  { timestamps: true }
);

roleSchema.index({ organizationId: 1, name: 1 }, { unique: true });

export type Role = InferSchemaType<typeof roleSchema>;
export default model("Role", roleSchema);
