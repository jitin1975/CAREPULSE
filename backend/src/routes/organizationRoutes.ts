import { Router } from "express";
import { createOrganization, listOrganizations } from "../controllers/organizationController";
import { createRole, listRoles, updateRole } from "../controllers/roleController";
import { requireAuth, requirePermission, requirePlatformOwner } from "../middleware/auth";

const router = Router();

router.use(requireAuth);

router.post("/", requirePlatformOwner, createOrganization);
router.get("/", listOrganizations);

router.get("/:organizationId/roles", listRoles);
router.post("/:organizationId/roles", requirePermission("manage_roles"), createRole);
router.patch("/:organizationId/roles/:roleId", requirePermission("manage_roles"), updateRole);

export default router;
