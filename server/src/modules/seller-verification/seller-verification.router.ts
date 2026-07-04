import { Router } from "express";
import { requireAuth, requireRole } from "../../middlewares";
import { createImageUpload } from "../../lib";
import { AppRequirements } from "../../constants";
import { sellerVerificationController } from "./seller-verification.composition";

const documentUpload = createImageUpload(
    AppRequirements.media.kycDocument.maxSizeMb.value
);

// User-facing: submit + check own status
export const sellerVerificationRouter = Router();
sellerVerificationRouter.use(requireAuth);
sellerVerificationRouter.post(
    "/",
    documentUpload.single("document"),
    sellerVerificationController.submit
);
sellerVerificationRouter.get("/me", sellerVerificationController.getMine);

// Review queue for staff — mounted under /admin/seller-verifications
// BEFORE the admin-only router so moderators aren't blocked by its gate
export const sellerVerificationAdminRouter = Router();
sellerVerificationAdminRouter.use(
    requireAuth,
    requireRole("admin", "moderator")
);
sellerVerificationAdminRouter.get("/", sellerVerificationController.list);
sellerVerificationAdminRouter.get(
    "/:id/document",
    sellerVerificationController.getDocument
);
sellerVerificationAdminRouter.post(
    "/:id/approve",
    sellerVerificationController.approve
);
sellerVerificationAdminRouter.post(
    "/:id/reject",
    sellerVerificationController.reject
);
