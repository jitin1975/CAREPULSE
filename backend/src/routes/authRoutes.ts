import { Router } from "express";
import {
  login,
  logout,
  me,
  startRegistration,
  resendOtp,
  verifyOtp,
  completeRegistration,
} from "../controllers/authController";
import { requireAuth } from "../middleware/auth";

const router = Router();

router.post("/register/start", startRegistration);
router.post("/register/resend-otp", resendOtp);
router.post("/register/verify-otp", verifyOtp);
router.post("/register/complete", completeRegistration);

router.post("/login", login);
router.post("/logout", logout);
router.get("/me", requireAuth, me);

export default router;
