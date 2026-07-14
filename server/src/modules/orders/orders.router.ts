import { Router } from "express";
import { requireAuth } from "../../middlewares";
import { ordersController } from "./orders.composition";

// A buyer's and seller's post-auction transactions.
export const ordersRouter = Router();
ordersRouter.use(requireAuth);
ordersRouter.get("/", ordersController.list);
ordersRouter.get("/:id", ordersController.getOne);
ordersRouter.post("/:id/ship", ordersController.ship);
ordersRouter.post("/:id/deliver", ordersController.deliver);
