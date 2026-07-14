import { Router } from "express";
import { requireAuth, requireRole } from "../../middlewares";
import { auditController } from "./audit.composition";

// The audit trail is sensitive — admin-only (moderators excluded).
export const auditAdminRouter = Router();
auditAdminRouter.use(requireAuth, requireRole("admin"));
auditAdminRouter.get("/", auditController.list);
