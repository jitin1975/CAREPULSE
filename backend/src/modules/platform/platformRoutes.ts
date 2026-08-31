import { Router } from "express";
import { getOverview, listPlatformUsers, setOwnerAccess } from "./platformController";
import { requireAuth, requirePlatformOwner } from "../../shared/middleware/auth";

const router = Router();

router.use(requireAuth, requirePlatformOwner);

router.get("/overview", getOverview);
router.get("/users", listPlatformUsers);
router.patch("/users/:userId/owner-access", setOwnerAccess);

export default router;
