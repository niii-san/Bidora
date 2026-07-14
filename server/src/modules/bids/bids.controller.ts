import { Request, Response } from "express";
import { asyncHandler, HttpError, HttpSuccess } from "../../utils";
import { hashIp } from "../../lib/ip-hash";
import { BidsService } from "./bids.service";
import { AppRequirements, ErrorCodes } from "../../constants";
import { ErrorDetail, Pagination } from "../../types";

const MAX_PAGE_SIZE = 100;

function buildPagination(
    page: number,
    limit: number,
    total: number
): Pagination {
    const totalPages = Math.max(1, Math.ceil(total / limit));
    return {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
    };
}

function pageParams(req: Request, defaultLimit: number) {
    const page = Math.max(1, parseInt(String(req.query.page)) || 1);
    const limit = Math.min(
        MAX_PAGE_SIZE,
        Math.max(1, parseInt(String(req.query.limit)) || defaultLimit)
    );
    return { page, limit };
}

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
            maxAmount,
            hashIp(req.ip)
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
        const { page, limit } = pageParams(req, 20);
        const { bidders, total, context } =
            await this.service.getLeaderboard(
                String(req.params.listingId),
                req.user ?? null,
                page,
                limit
            );

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "Bidders",
                    { bidders, context },
                    req.meta,
                    buildPagination(page, limit, total)
                )
            );
    });

    // ---- staff ----

    staffHistory = asyncHandler(async (req: Request, res: Response) => {
        const { page, limit } = pageParams(req, 50);
        const { bids, total } = await this.service.getStaffHistory(
            String(req.params.listingId),
            page,
            limit
        );

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "Bid history",
                    { bids },
                    req.meta,
                    buildPagination(page, limit, total)
                )
            );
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

        await this.service.retractBid(
            req.user!,
            String(req.params.bidId),
            reason
        );

        return res
            .status(200)
            .json(new HttpSuccess(200, "Bid retracted", null, req.meta));
    });

    listFlags = asyncHandler(async (req: Request, res: Response) => {
        const { page, limit } = pageParams(req, 20);
        const statusRaw = String(req.query.status);
        const status =
            statusRaw === "open" || statusRaw === "reviewed"
                ? statusRaw
                : undefined;

        const { flags, total } = await this.service.listBidFlags(
            status,
            page,
            limit
        );

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "Shill flags",
                    { flags },
                    req.meta,
                    buildPagination(page, limit, total)
                )
            );
    });

    reviewFlag = asyncHandler(async (req: Request, res: Response) => {
        await this.service.reviewBidFlag(req.user!, String(req.params.id));
        return res
            .status(200)
            .json(new HttpSuccess(200, "Flag reviewed", null, req.meta));
    });

    removeListing = asyncHandler(async (req: Request, res: Response) => {
        const reason = String(req.body?.reason ?? "").trim();
        if (!reason || reason.length > 500) {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                "A removal reason is required (max 500 characters)",
                [fieldError("reason", "A removal reason is required")]
            );
        }
        await this.service.adminRemoveListing(
            req.user!,
            String(req.params.listingId),
            reason
        );
        return res
            .status(200)
            .json(new HttpSuccess(200, "Listing removed", null, req.meta));
    });
}
