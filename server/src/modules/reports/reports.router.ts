import { Router } from "express";
import { requireAuth, requireRole } from "../../middlewares";
import { reportsController } from "./reports.composition";

// Any signed-in user can file a report.
export const reportsRouter = Router();
reportsRouter.post("/", requireAuth, reportsController.create);

// Moderation queue — admin + moderator.
export const reportsAdminRouter = Router();
reportsAdminRouter.use(requireAuth, requireRole("admin", "moderator"));
reportsAdminRouter.get("/", reportsController.list);
reportsAdminRouter.post("/:id/resolve", reportsController.resolve);
