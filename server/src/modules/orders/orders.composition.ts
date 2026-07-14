import { pgdb, pgSchema } from "../../db";
import { OrdersController } from "./orders.controller";
import { OrdersRepository } from "./orders.repository";
import { OrdersService } from "./orders.service";
import { notificationsService } from "../notifications/notifications.composition";

export const ordersRepository = new OrdersRepository(pgdb, pgSchema);
export const ordersService = new OrdersService(
    ordersRepository,
    notificationsService
);
export const ordersController = new OrdersController(ordersService);
