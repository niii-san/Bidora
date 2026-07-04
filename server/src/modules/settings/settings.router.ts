import { Router } from "express";
import { requireAuth, requireRole } from "../../middlewares";
import { settingsController } from "./settings.composition";

// Public read — sellers need to know if pre-moderation is on
export const settingsRouter = Router();
settingsRouter.get("/", settingsController.getSettings);

// Admin write — mounted under /admin/settings
export const settingsAdminRouter = Router();
settingsAdminRouter.use(requireAuth, requireRole("admin"));
settingsAdminRouter.patch("/", settingsController.updateSettings);
