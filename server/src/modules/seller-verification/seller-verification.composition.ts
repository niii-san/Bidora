import { pgdb, pgSchema } from "../../db";
import { SellerVerificationController } from "./seller-verification.controller";
import { SellerVerificationRepository } from "./seller-verification.repository";
import { SellerVerificationService } from "./seller-verification.service";
import { notificationsService } from "../notifications/notifications.composition";

const sellerVerificationRepository = new SellerVerificationRepository(
    pgdb,
    pgSchema
);
const sellerVerificationService = new SellerVerificationService(
    sellerVerificationRepository,
    notificationsService
);
export const sellerVerificationController = new SellerVerificationController(
    sellerVerificationService
);
