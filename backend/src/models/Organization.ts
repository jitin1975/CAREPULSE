import { Schema, model, InferSchemaType } from "mongoose";

const organizationSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ["hospital", "pharmacy", "independent", "other"],
      required: true,
    },
    status: { type: String, enum: ["active", "disabled"], default: "active" },
    contactEmail: { type: String, lowercase: true, trim: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

export type Organization = InferSchemaType<typeof organizationSchema>;
export default model("Organization", organizationSchema);
