import { Request, Response } from "express";
import { asyncHandler, HttpError, HttpSuccess } from "../../utils";
import { BidsService } from "./bids.service";
import { AppRequirements, ErrorCodes } from "../../constants";
import { ErrorDetail } from "../../types";

function fieldError(field: string, message: string): ErrorDetail {
    return { field, code: ErrorCodes.input.invalid.code, message };
}

export class BidsController {
    constructor(private service: BidsService) {}

    place = asyncHandler(async (req: Request, res: Response) => {
        const rules = AppRequirements.bid;
        const maxAmount = Number(req.body?.maxAmount);
        if (
            !Number.isInteger(maxAmount) ||
            maxAmount < 1 ||
            maxAmount > rules.amount.max.value
        ) {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                "Input validations failed",
                [
                    fieldError(
                        "maxAmount",
                        Number.isInteger(maxAmount) &&
                        maxAmount > rules.amount.max.value
                            ? rules.amount.max.errorMessage
                            : "Your maximum bid must be a whole number of rupees"
                    )
                ]
            );
        }

        const context = await this.service.placeBid(
            req.user!,
            String(req.params.listingId),
            maxAmount
        );

        return res.status(201).json(
            new HttpSuccess(
                201,
                context.isLeading
                    ? "You are the highest bidder"
                    : "You were outbid instantly — another bidder holds a higher maximum",
                { context },
                req.meta
            )
        );
    });

    leaderboard = asyncHandler(async (req: Request, res: Response) => {
        const { bidders, context } = await this.service.getLeaderboard(
            String(req.params.listingId),
            req.user ?? null
        );

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "Bidders",
                    { bidders, context },
                    req.meta
                )
            );
    });

    // ---- staff ----

    staffHistory = asyncHandler(async (req: Request, res: Response) => {
        const bids = await this.service.getStaffHistory(
            String(req.params.listingId)
        );

        return res
            .status(200)
            .json(new HttpSuccess(200, "Bid history", { bids }, req.meta));
    });

    retract = asyncHandler(async (req: Request, res: Response) => {
        const rules = AppRequirements.bid.retractionReason;
        const reason = String(req.body?.reason ?? "").trim();
        if (!reason || reason.length > rules.length.max.value) {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                "Input validations failed",
                [
                    fieldError(
                        "reason",
                        reason
                            ? rules.length.max.errorMessage
                            : "A retraction reason is required"
                    )
                ]
            );
        }

        const bids = await this.service.retractBid(
            req.user!,
            String(req.params.bidId),
            reason
        );

        return res
            .status(200)
            .json(new HttpSuccess(200, "Bid retracted", { bids }, req.meta));
    });
}
