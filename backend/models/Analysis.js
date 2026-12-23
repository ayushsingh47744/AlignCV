import mongoose from "mongoose";
import { createHash } from "node:crypto";
const schema = new mongoose.Schema(
  {
    owner: { type: String, required: true, index: true },
    total: { type: Number, min: 0, max: 100, required: true },
    found: Number,
    terms: Number,
    createdAt: { type: Date, default: Date.now, expires: "30d" },
  },
  { bufferCommands: false },
);
export const Analysis = mongoose.model("Analysis", schema);
export const ready = () => mongoose.connection.readyState === 1;
export function owner(req) {
  const key = req.get("X-History-Key");
  return /^[a-f0-9]{64}$/.test(key || "")
    ? createHash("sha256").update(key).digest("hex")
    : null;
}
export async function connect() {
  if (!process.env.MONGODB_URI) return;
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 4000,
      maxPoolSize: 5,
    });
    await Analysis.init();
    console.log("MongoDB connected");
  } catch {
    console.warn(
      "History unavailable. Verify MONGODB_URI and database network access.",
    );
  }
}
