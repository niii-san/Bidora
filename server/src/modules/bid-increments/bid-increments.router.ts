import { Router } from "express";
import { requireAuth, requireRole } from "../../middlewares";
import { bidIncrementsController } from "./bid-increments.composition";

// Public read — bidders/sellers see the increment ladder
export const bidIncrementsRouter = Router();
bidIncrementsRouter.get("/", bidIncrementsController.list);

// Admin replace — mounted under /admin/bid-increments
export const bidIncrementsAdminRouter = Router();
bidIncrementsAdminRouter.use(requireAuth, requireRole("admin"));
bidIncrementsAdminRouter.put("/", bidIncrementsController.replace);
