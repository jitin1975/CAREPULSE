import { Router } from "express";
import { createVital, listVitals, latestVitals } from "./vital.controller";
import { requireAuth } from "../../shared/middleware/auth";

const router = Router();

router.use(requireAuth);

router.post("/", createVital);
router.get("/patients/:patientId", listVitals);
router.get("/patients/:patientId/latest", latestVitals);

export default router;
