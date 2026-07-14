import { pgdb, pgSchema } from "../../db";
import { NotificationsController } from "./notifications.controller";
import { NotificationsRepository } from "./notifications.repository";
import { NotificationsService } from "./notifications.service";

export const notificationsRepository = new NotificationsRepository(
    pgdb,
    pgSchema
);
export const notificationsService = new NotificationsService(
    notificationsRepository
);
export const notificationsController = new NotificationsController(
    notificationsService
);
