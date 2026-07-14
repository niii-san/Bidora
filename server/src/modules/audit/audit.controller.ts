import { Request, Response } from "express";
import { asyncHandler, HttpSuccess } from "../../utils";
import { Pagination } from "../../types";
import { AuditService } from "./audit.service";

const MAX_PAGE_SIZE = 50;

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

export class AuditController {
    constructor(private service: AuditService) {}

    list = asyncHandler(async (req: Request, res: Response) => {
        const page = Math.max(1, parseInt(String(req.query.page)) || 1);
        const limit = Math.min(
            MAX_PAGE_SIZE,
            Math.max(1, parseInt(String(req.query.limit)) || 25)
        );
        // narrow by a dotted-action prefix, e.g. "escrow" or "dispute"
        const prefixRaw = req.query.action;
        const actionPrefix =
            typeof prefixRaw === "string" && /^[a-z_.]{1,40}$/.test(prefixRaw)
                ? prefixRaw
                : undefined;

        const { logs, total } = await this.service.list(
            actionPrefix,
            page,
            limit
        );

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "Audit log",
                    { logs },
                    req.meta,
                    buildPagination(page, limit, total)
                )
            );
    });
}
