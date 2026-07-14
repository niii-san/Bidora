import { Request, Response } from "express";
import { asyncHandler, HttpError, HttpSuccess } from "../../utils";
import { ErrorCodes } from "../../constants";
import { Pagination } from "../../types";
import { ReportsService } from "./reports.service";
import { ReportStatus } from "./reports.types";

const MAX_PAGE_SIZE = 40;
const STATUSES: ReportStatus[] = ["open", "reviewing", "resolved", "dismissed"];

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

export class ReportsController {
    constructor(private service: ReportsService) {}

    create = asyncHandler(async (req: Request, res: Response) => {
        const report = await this.service.createReport(req.user!, {
            targetType: req.body?.targetType,
            targetId: req.body?.targetId,
            reason: req.body?.reason,
            details: req.body?.details
        });
        return res
            .status(201)
            .json(new HttpSuccess(201, "Report submitted", { report }, req.meta));
    });

    list = asyncHandler(async (req: Request, res: Response) => {
        const page = Math.max(1, parseInt(String(req.query.page)) || 1);
        const limit = Math.min(
            MAX_PAGE_SIZE,
            Math.max(1, parseInt(String(req.query.limit)) || 20)
        );
        const statusRaw = String(req.query.status);
        const status = STATUSES.includes(statusRaw as ReportStatus)
            ? (statusRaw as ReportStatus)
            : undefined;

        const { reports, total } = await this.service.listReports(
            status,
            page,
            limit
        );

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "Reports",
                    { reports },
                    req.meta,
                    buildPagination(page, limit, total)
                )
            );
    });

    resolve = asyncHandler(async (req: Request, res: Response) => {
        const decision = req.body?.decision;
        if (decision !== "resolved" && decision !== "dismissed") {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                "decision must be 'resolved' or 'dismissed'",
                []
            );
        }
        const note =
            typeof req.body?.note === "string" && req.body.note.trim()
                ? req.body.note.trim().slice(0, 500)
                : null;

        const report = await this.service.resolveReport(
            req.user!,
            String(req.params.id),
            decision,
            note
        );
        return res
            .status(200)
            .json(new HttpSuccess(200, "Report updated", { report }, req.meta));
    });
}
