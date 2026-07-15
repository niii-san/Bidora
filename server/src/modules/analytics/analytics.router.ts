import { Router } from "express";
import { requireAuth, requireRole } from "../../middlewares";
import { analyticsController } from "./analytics.composition";

// A seller's own per-listing performance.
export const analyticsRouter = Router();
analyticsRouter.get("/seller", requireAuth, analyticsController.seller);

// Platform-wide analytics — admin + moderator.
export const analyticsAdminRouter = Router();
analyticsAdminRouter.use(requireAuth, requireRole("admin", "moderator"));
analyticsAdminRouter.get("/", analyticsController.admin);
