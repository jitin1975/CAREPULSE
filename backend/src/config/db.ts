import dns from "dns";
import mongoose from "mongoose";

// local router's DNS doesn't resolve SRV records that mongodb+srv:// needs
dns.setServers(["8.8.8.8"]);

export async function connectDB(): Promise<void> {
  const url = process.env.MONGODB_URI;
  if (!url) throw new Error("MONGODB_URI is not set");
  await mongoose.connect(url);
}
