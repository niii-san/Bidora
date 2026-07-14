import { Router } from "express";
import { requireAuth } from "../../middlewares";
import { notificationsController } from "./notifications.composition";

// All notification routes are personal to the signed-in user.
export const notificationsRouter = Router();

notificationsRouter.get("/", requireAuth, notificationsController.list);
notificationsRouter.get(
    "/unread-count",
    requireAuth,
    notificationsController.unreadCount
);
notificationsRouter.get(
    "/preferences",
    requireAuth,
    notificationsController.getPreferences
);
notificationsRouter.put(
    "/preferences",
    requireAuth,
    notificationsController.updatePreferences
);
notificationsRouter.post(
    "/read-all",
    requireAuth,
    notificationsController.markAllRead
);
notificationsRouter.patch(
    "/:id/read",
    requireAuth,
    notificationsController.markRead
);
