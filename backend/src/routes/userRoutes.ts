import { Router } from "express";
import { assignDoctor, listDoctors, listPatients } from "../controllers/userController";
import { requireAuth, requireRole } from "../middleware/auth";

const router = Router();

router.use(requireAuth);

router.get("/patients", requireRole("owner", "doctor"), listPatients);
router.get("/doctors", requireRole("owner"), listDoctors);
router.patch("/patients/:id/assign-doctor", requireRole("owner"), assignDoctor);

export default router;
