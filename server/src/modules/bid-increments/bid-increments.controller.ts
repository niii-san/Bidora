import { Request, Response } from "express";
import { asyncHandler, HttpError, HttpSuccess } from "../../utils";
import { BidIncrementsService } from "./bid-increments.service";
import { ErrorCodes } from "../../constants";

export class BidIncrementsController {
    constructor(private service: BidIncrementsService) {}

    list = asyncHandler(async (req: Request, res: Response) => {
        const tiers = await this.service.listTiers();

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "Bid increment tiers",
                    { tiers },
                    req.meta
                )
            );
    });

    replace = asyncHandler(async (req: Request, res: Response) => {
        const input = req.body?.tiers;
        if (!Array.isArray(input)) {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                "Request body must contain a tiers array",
                []
            );
        }

        const tiers = await this.service.replaceTiers(
            input.map((tier) => ({
                upToAmount:
                    tier?.upToAmount === null ? null : Number(tier?.upToAmount),
                increment: Number(tier?.increment)
            }))
        );

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "Bid increment tiers updated",
                    { tiers },
                    req.meta
                )
            );
    });
}
