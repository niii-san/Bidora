import { pgdb, pgSchema } from "../../db";
import { BidsController } from "./bids.controller";
import { BidsRepository } from "./bids.repository";
import { BidsService } from "./bids.service";
import { bidIncrementsService } from "../bid-increments/bid-increments.composition";
import { walletService } from "../wallet/wallet.composition";

export const bidsRepository = new BidsRepository(pgdb, pgSchema);
export const bidsService = new BidsService(
    bidsRepository,
    bidIncrementsService,
    walletService
);
export const bidsController = new BidsController(bidsService);
