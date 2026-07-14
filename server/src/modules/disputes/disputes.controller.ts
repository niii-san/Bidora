import { Request, Response } from "express";
import { asyncHandler, HttpError, HttpSuccess } from "../../utils";
import { ErrorCodes } from "../../constants";
import { Pagination } from "../../types";
import { DisputesService } from "./disputes.service";
import { DisputeStatus } from "./disputes.types";

const MAX_PAGE_SIZE = 40;
const STATUSES: DisputeStatus[] = [
    "open",
    "under_review",
    "resolved",
    "rejected"
];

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

export class DisputesController {
    constructor(private service: DisputesService) {}

    open = asyncHandler(async (req: Request, res: Response) => {
        const dispute = await this.service.openDispute(
            req.user!,
            String(req.params.id),
            req.body?.reason,
            req.body?.details
        );
        return res
            .status(201)
            .json(new HttpSuccess(201, "Dispute opened", { dispute }, req.meta));
    });

    getForOrder = asyncHandler(async (req: Request, res: Response) => {
        const dispute = await this.service.getForOrder(
            req.user!.id,
            String(req.params.id)
        );
        return res
            .status(200)
            .json(new HttpSuccess(200, "Dispute", { dispute }, req.meta));
    });

    list = asyncHandler(async (req: Request, res: Response) => {
        const page = Math.max(1, parseInt(String(req.query.page)) || 1);
        const limit = Math.min(
            MAX_PAGE_SIZE,
            Math.max(1, parseInt(String(req.query.limit)) || 20)
        );
        const statusRaw = String(req.query.status);
        const status = STATUSES.includes(statusRaw as DisputeStatus)
            ? (statusRaw as DisputeStatus)
            : undefined;

        const { disputes, total } = await this.service.listDisputes(
            status,
            page,
            limit
        );

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "Disputes",
                    { disputes },
                    req.meta,
                    buildPagination(page, limit, total)
                )
            );
    });

    update = asyncHandler(async (req: Request, res: Response) => {
        const status = req.body?.status;
        if (
            status !== "under_review" &&
            status !== "resolved" &&
            status !== "rejected"
        ) {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                "status must be 'under_review', 'resolved' or 'rejected'",
                []
            );
        }
        const note =
            typeof req.body?.note === "string" && req.body.note.trim()
                ? req.body.note.trim().slice(0, 1000)
                : null;

        const dispute = await this.service.updateDispute(
            req.user!,
            String(req.params.id),
            status,
            note
        );
        return res
            .status(200)
            .json(new HttpSuccess(200, "Dispute updated", { dispute }, req.meta));
    });
}
