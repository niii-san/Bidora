import { Router } from "express";
import { requireAuth, requireRole } from "../../middlewares";
import { disputesController } from "./disputes.composition";

// Party actions — mounted under /orders.
export const orderDisputesRouter = Router();
orderDisputesRouter.post(
    "/:id/disputes",
    requireAuth,
    disputesController.open
);
orderDisputesRouter.get(
    "/:id/dispute",
    requireAuth,
    disputesController.getForOrder
);

// Mediation queue — admin + moderator.
export const disputesAdminRouter = Router();
disputesAdminRouter.use(requireAuth, requireRole("admin", "moderator"));
disputesAdminRouter.get("/", disputesController.list);
disputesAdminRouter.post("/:id", disputesController.update);
