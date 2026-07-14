import { pgdb, pgSchema } from "../../db";
import { ReviewsController } from "./reviews.controller";
import { ReviewsRepository } from "./reviews.repository";
import { ReviewsService } from "./reviews.service";
import { ordersRepository } from "../orders/orders.composition";
import { notificationsService } from "../notifications/notifications.composition";

export const reviewsRepository = new ReviewsRepository(pgdb, pgSchema);
export const reviewsService = new ReviewsService(
    reviewsRepository,
    ordersRepository,
    notificationsService
);
export const reviewsController = new ReviewsController(reviewsService);
