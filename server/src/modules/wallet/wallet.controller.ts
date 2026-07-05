import { Request, Response } from "express";
import { asyncHandler, HttpError, HttpSuccess } from "../../utils";
import { WalletService } from "./wallet.service";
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

function fieldError(field: string, message: string): ErrorDetail {
    return { field, code: ErrorCodes.input.invalid.code, message };
}

function pageParams(req: Request) {
    const page = Math.max(1, parseInt(String(req.query.page)) || 1);
    const limit = Math.min(
        MAX_PAGE_SIZE,
        Math.max(1, parseInt(String(req.query.limit)) || 20)
    );
    return { page, limit };
}

export class WalletController {
    constructor(private service: WalletService) {}

    me = asyncHandler(async (req: Request, res: Response) => {
        const { page, limit } = pageParams(req);
        const { wallet, transactions, total } =
            await this.service.getWallet(req.user!.id, page, limit);

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "Your wallet",
                    { wallet, transactions },
                    req.meta,
                    buildPagination(page, limit, total)
                )
            );
    });

    // ---- admin ----

    adminWallet = asyncHandler(async (req: Request, res: Response) => {
        const { page, limit } = pageParams(req);
        const { wallet, transactions, total } =
            await this.service.getWallet(
                String(req.params.id),
                page,
                limit
            );

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "User wallet",
                    { wallet, transactions },
                    req.meta,
                    buildPagination(page, limit, total)
                )
            );
    });

    adjust = asyncHandler(async (req: Request, res: Response) => {
        const rules = AppRequirements.wallet;
        const errors: ErrorDetail[] = [];

        const amount = Number(req.body?.amount);
        if (
            !Number.isInteger(amount) ||
            amount === 0 ||
            Math.abs(amount) > rules.adjustment.max.value
        ) {
            errors.push(
                fieldError(
                    "amount",
                    Number.isInteger(amount) &&
                    Math.abs(amount) > rules.adjustment.max.value
                        ? rules.adjustment.max.errorMessage
                        : "amount must be a non-zero whole number of rupees (negative to debit)"
                )
            );
        }
        const reason = String(req.body?.reason ?? "").trim();
        if (!reason) {
            errors.push(fieldError("reason", "A reason is required"));
        } else if (reason.length > rules.reason.length.max.value) {
            errors.push(
                fieldError("reason", rules.reason.length.max.errorMessage)
            );
        }
        if (errors.length > 0) {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                "Input validations failed",
                errors
            );
        }

        const wallet = await this.service.adjustBalance(
            req.user!,
            String(req.params.id),
            amount,
            reason
        );

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    amount > 0 ? "Balance credited" : "Balance debited",
                    { wallet },
                    req.meta
                )
            );
    });

    // ---- escrows ----

    listEscrows = asyncHandler(async (req: Request, res: Response) => {
        const { page, limit } = pageParams(req);
        const status = ["held", "released", "refunded"].includes(
            String(req.query.status)
        )
            ? (String(req.query.status) as "held" | "released" | "refunded")
            : undefined;

        const { escrows, total } = await this.service.listEscrows(
            status,
            page,
            limit
        );

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "Escrows",
                    { escrows },
                    req.meta,
                    buildPagination(page, limit, total)
                )
            );
    });

    releaseEscrow = asyncHandler(async (req: Request, res: Response) => {
        await this.service.resolveEscrow(
            req.user!,
            String(req.params.id),
            "released"
        );
        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "Escrow released to the seller",
                    null,
                    req.meta
                )
            );
    });

    refundEscrow = asyncHandler(async (req: Request, res: Response) => {
        await this.service.resolveEscrow(
            req.user!,
            String(req.params.id),
            "refunded"
        );
        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "Escrow refunded to the buyer",
                    null,
                    req.meta
                )
            );
    });
}
