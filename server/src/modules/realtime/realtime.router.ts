import { Router } from "express";
import { requireAuth } from "../../middlewares";
import { realtimeController } from "./realtime.composition";

export const realtimeRouter = Router();
realtimeRouter.post("/ticket", requireAuth, realtimeController.issueTicket);
