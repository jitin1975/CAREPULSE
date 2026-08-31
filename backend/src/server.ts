import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { connectDB } from "./config/db";
import authRoutes from "./modules/auth/authRoutes";
import organizationRoutes from "./modules/organizations/organizationRoutes";
import accessRequestRoutes from "./modules/access/accessRequestRoutes";
import consentRoutes from "./modules/consent/consentRoutes";
import vitalRoutes from "./modules/vitals/vital.routes";
import platformRoutes from "./modules/platform/platformRoutes";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.use("/api/auth", authRoutes);
app.use("/api/organizations", organizationRoutes);
app.use("/api/access-requests", accessRequestRoutes);
app.use("/api/consent", consentRoutes);
app.use("/api/vitals", vitalRoutes);
app.use("/api/platform", platformRoutes);

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err.message);
  res.status(500).json({ message: err.message || "Internal server error" });
});

async function start() {
  await connectDB();
  app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
}

start().catch((err) => {
  console.error("Failed to start server:", err.message);
  process.exit(1);
});
