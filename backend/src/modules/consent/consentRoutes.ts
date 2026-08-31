import { Router } from "express";
import { createConsent, listConsent, revokeConsent } from "./consentController";
import { requireAuth } from "../../shared/middleware/auth";

const router = Router();

router.use(requireAuth);

router.post("/", createConsent);
router.get("/", listConsent);
router.patch("/:id/revoke", revokeConsent);

export default router;
