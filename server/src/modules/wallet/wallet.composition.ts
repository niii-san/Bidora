import { pgdb, pgSchema } from "../../db";
import { WalletController } from "./wallet.controller";
import { WalletRepository } from "./wallet.repository";
import { WalletService } from "./wallet.service";
import { ordersService } from "../orders/orders.composition";
import { notificationsService } from "../notifications/notifications.composition";
import { settingsService } from "../settings/settings.composition";

export const walletRepository = new WalletRepository(pgdb, pgSchema);
export const walletService = new WalletService(
    walletRepository,
    ordersService,
    notificationsService,
    settingsService
);
export const walletController = new WalletController(walletService);
