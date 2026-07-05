import { Router } from "express";
import { requireAuth, requireRole } from "../../middlewares";
import { walletController } from "./wallet.composition";

export const walletRouter = Router();
walletRouter.get("/", requireAuth, walletController.me);

// Mounted under /admin — manual balance management is admin-only
export const walletAdminRouter = Router();
walletAdminRouter.use(requireAuth, requireRole("admin"));
walletAdminRouter.get("/users/:id/wallet", walletController.adminWallet);
walletAdminRouter.post("/users/:id/balance", walletController.adjust);
