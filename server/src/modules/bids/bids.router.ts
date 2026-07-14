import { Router } from "express";
import { optionalAuth, requireAuth, requireRole } from "../../middlewares";
import { bidsController } from "./bids.composition";

// Mounted under /listings alongside the listings router
export const bidsRouter = Router();
bidsRouter.get("/:listingId/bids", optionalAuth, bidsController.leaderboard);
bidsRouter.post("/:listingId/bids", requireAuth, bidsController.place);

// Mounted under /admin — real identities; retraction is admin-only
export const bidsAdminRouter = Router();
bidsAdminRouter.use(requireAuth, requireRole("admin", "moderator"));
bidsAdminRouter.get(
    "/listings/:listingId/bids",
    bidsController.staffHistory
);
bidsAdminRouter.post(
    "/bids/:bidId/retract",
    requireRole("admin"),
    bidsController.retract
);
// Shill soft-flags queue (admin + moderator)
bidsAdminRouter.get("/bid-flags", bidsController.listFlags);
bidsAdminRouter.post("/bid-flags/:id/review", bidsController.reviewFlag);
// Admin takedown of a listing (admin only)
bidsAdminRouter.post(
    "/listings/:listingId/remove",
    requireRole("admin"),
    bidsController.removeListing
);
