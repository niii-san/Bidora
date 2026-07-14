import { Router } from "express";
import { requireAuth, requireRole } from "../../middlewares";
import { adminController } from "./admin.composition";

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRole("admin"));

adminRouter.get("/users", adminController.listUsers);
adminRouter.post("/users/:id/suspend", adminController.suspendUser);
adminRouter.post("/users/:id/unsuspend", adminController.unsuspendUser);
adminRouter.post("/users/:id/role", adminController.changeRole);
