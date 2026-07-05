import { Router } from "express";
import { requireAuth, optionalAuth } from "../../middlewares";
import { watchlistController } from "./watchlist.composition";

// Watch toggle + state, mounted under /listings alongside the listing
// routers. `/:id/watch` never collides with the listings `/:id` route.
export const listingWatchRouter = Router();
listingWatchRouter.get(
    "/:id/watch",
    optionalAuth,
    watchlistController.getState
);
listingWatchRouter.post("/:id/watch", requireAuth, watchlistController.watch);
listingWatchRouter.delete(
    "/:id/watch",
    requireAuth,
    watchlistController.unwatch
);

// The signed-in user's saved auctions, mounted at /watchlist.
export const watchlistRouter = Router();
watchlistRouter.get("/", requireAuth, watchlistController.getMine);
