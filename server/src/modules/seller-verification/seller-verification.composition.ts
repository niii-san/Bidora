import { pgdb, pgSchema } from "../../db";
import { SellerVerificationController } from "./seller-verification.controller";
import { SellerVerificationRepository } from "./seller-verification.repository";
import { SellerVerificationService } from "./seller-verification.service";

const sellerVerificationRepository = new SellerVerificationRepository(
    pgdb,
    pgSchema
);
const sellerVerificationService = new SellerVerificationService(
    sellerVerificationRepository
);
export const sellerVerificationController = new SellerVerificationController(
    sellerVerificationService
);
