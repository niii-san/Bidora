import { pgdb, pgSchema } from "../../db";
import { DisputesController } from "./disputes.controller";
import { DisputesRepository } from "./disputes.repository";
import { DisputesService } from "./disputes.service";
import { ordersRepository } from "../orders/orders.composition";
import { notificationsService } from "../notifications/notifications.composition";

export const disputesRepository = new DisputesRepository(pgdb, pgSchema);
export const disputesService = new DisputesService(
    disputesRepository,
    ordersRepository,
    notificationsService
);
export const disputesController = new DisputesController(disputesService);
