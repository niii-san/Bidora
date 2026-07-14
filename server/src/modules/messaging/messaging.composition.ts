import { pgdb, pgSchema } from "../../db";
import { MessagingController } from "./messaging.controller";
import { MessagingRepository } from "./messaging.repository";
import { MessagingService } from "./messaging.service";
import { ordersRepository } from "../orders/orders.composition";
import { listingsRepository } from "../listings/listings.composition";
import { notificationsService } from "../notifications/notifications.composition";

export const messagingRepository = new MessagingRepository(pgdb, pgSchema);
export const messagingService = new MessagingService(
    messagingRepository,
    ordersRepository,
    listingsRepository,
    notificationsService
);
export const messagingController = new MessagingController(messagingService);
