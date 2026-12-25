import { Schema, model } from "mongoose";

const userSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, required: true, enum: ["VIEWER", "OPERATOR"] },
  },
  {
    versionKey: false,
    timestamps: true,
    strict: "throw",
    collection: "users",
  },
);

export const UserModel = model("User", userSchema);
