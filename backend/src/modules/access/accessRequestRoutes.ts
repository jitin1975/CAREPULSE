import { Router } from "express";
import {
  approveAccessRequest,
  createAccessRequest,
  listAccessRequests,
  rejectAccessRequest,
} from "./accessRequestController";
import { requireAuth } from "../../shared/middleware/auth";

const router = Router();

router.use(requireAuth);

router.post("/", createAccessRequest);
router.get("/", listAccessRequests);
router.patch("/:id/approve", approveAccessRequest);
router.patch("/:id/reject", rejectAccessRequest);

export default router;
