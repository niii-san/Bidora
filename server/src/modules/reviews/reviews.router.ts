import { Router } from "express";
import { requireAuth } from "../../middlewares";
import { reviewsController } from "./reviews.composition";

// Order reviews — mounted under /orders. Both are party-gated in the service.
export const orderReviewsRouter = Router();
orderReviewsRouter.get(
    "/:id/reviews",
    requireAuth,
    reviewsController.listOrderReviews
);
orderReviewsRouter.post(
    "/:id/reviews",
    requireAuth,
    reviewsController.createOrderReview
);

// Public reviews about a user — mounted under /users.
export const userReviewsRouter = Router();
userReviewsRouter.get("/:id/reviews", reviewsController.listUserReviews);
