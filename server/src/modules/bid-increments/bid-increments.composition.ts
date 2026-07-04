import { pgdb, pgSchema } from "../../db";
import { BidIncrementsController } from "./bid-increments.controller";
import { BidIncrementsRepository } from "./bid-increments.repository";
import { BidIncrementsService } from "./bid-increments.service";

const bidIncrementsRepository = new BidIncrementsRepository(pgdb, pgSchema);
export const bidIncrementsService = new BidIncrementsService(
    bidIncrementsRepository
);
export const bidIncrementsController = new BidIncrementsController(
    bidIncrementsService
);
