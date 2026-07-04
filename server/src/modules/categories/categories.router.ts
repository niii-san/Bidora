import { Router } from "express";
import { requireAuth, requireRole } from "../../middlewares";
import { categoriesController } from "./categories.composition";

// Public: the active taxonomy as a tree
export const categoriesRouter = Router();
categoriesRouter.get("/", categoriesController.getTree);

// Admin CRUD — mounted under /admin/categories
export const categoriesAdminRouter = Router();
categoriesAdminRouter.use(requireAuth, requireRole("admin"));
categoriesAdminRouter.get("/", categoriesController.listForAdmin);
categoriesAdminRouter.post("/", categoriesController.create);
categoriesAdminRouter.patch("/:id", categoriesController.update);
categoriesAdminRouter.delete("/:id", categoriesController.remove);
