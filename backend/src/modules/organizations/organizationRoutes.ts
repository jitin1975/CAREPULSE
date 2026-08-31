import { Router } from "express";
import {
  createOrganization,
  listOrganizations,
  getOrganization,
  updateOrganization,
  updateOrganizationInfo,
  getOrganizationOverview,
} from "./organizationController";
import { createRole, listRoles, updateRole } from "./roleController";
import { addOrUpdateMember, listMembers, updateMember, listMyOrganizations } from "./membershipController";
import { requireAuth, requireOrgManage, requirePlatformOwner } from "../../shared/middleware/auth";

const router = Router();

router.use(requireAuth);

router.post("/", requirePlatformOwner, createOrganization);
router.get("/", listOrganizations);
// must be registered before "/:organizationId" — otherwise Express treats "mine" as an organizationId
router.get("/mine", listMyOrganizations);

router.get("/:organizationId", getOrganization);
router.patch("/:organizationId", requirePlatformOwner, updateOrganization);
router.patch("/:organizationId/info", requireOrgManage("manage_users"), updateOrganizationInfo);
router.get("/:organizationId/overview", requireOrgManage("manage_users"), getOrganizationOverview);

router.get("/:organizationId/roles", listRoles);
router.post("/:organizationId/roles", requireOrgManage("manage_roles"), createRole);
router.patch("/:organizationId/roles/:roleId", requireOrgManage("manage_roles"), updateRole);

router.get("/:organizationId/members", requireOrgManage("manage_users"), listMembers);
router.post("/:organizationId/members", requireOrgManage("manage_users"), addOrUpdateMember);
router.patch("/:organizationId/members/:membershipId", requireOrgManage("manage_users"), updateMember);

export default router;
