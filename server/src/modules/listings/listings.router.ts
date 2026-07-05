import { Router } from "express";
import {
    requireAuth,
    optionalAuth,
    requireRole
} from "../../middlewares";
import { createImageUpload } from "../../lib";
import { AppRequirements } from "../../constants";
import { listingsController } from "./listings.composition";

const listingImageUpload = createImageUpload(
    AppRequirements.media.listingImage.maxSizeMb.value
);

export const listingsRouter = Router();

listingsRouter.get("/", optionalAuth, listingsController.browse);
listingsRouter.get("/me", requireAuth, listingsController.getMine);
listingsRouter.get("/rails", optionalAuth, listingsController.rails);
listingsRouter.get("/:id", optionalAuth, listingsController.getOne);
listingsRouter.get("/:id/similar", optionalAuth, listingsController.similar);

listingsRouter.post("/", requireAuth, listingsController.create);
listingsRouter.patch("/:id", requireAuth, listingsController.update);
listingsRouter.post("/:id/publish", requireAuth, listingsController.publish);
listingsRouter.post("/:id/cancel", requireAuth, listingsController.cancel);
listingsRouter.delete("/:id", requireAuth, listingsController.remove);

listingsRouter.post(
    "/:id/images",
    requireAuth,
    listingImageUpload.array(
        "images",
        AppRequirements.media.listingImage.count.max.value
    ),
    listingsController.addImages
);
listingsRouter.delete(
    "/:id/images/:imageId",
    requireAuth,
    listingsController.deleteImage
);
listingsRouter.patch(
    "/:id/images/order",
    requireAuth,
    listingsController.reorderImages
);

// Moderation queue — mounted under /admin/listings (admin + moderator)
export const listingsAdminRouter = Router();
listingsAdminRouter.use(requireAuth, requireRole("admin", "moderator"));
listingsAdminRouter.get("/", listingsController.moderationQueue);
listingsAdminRouter.post("/:id/approve", listingsController.approve);
listingsAdminRouter.post("/:id/reject", listingsController.reject);
