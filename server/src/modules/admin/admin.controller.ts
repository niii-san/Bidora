import { Request, Response } from "express";
import { asyncHandler, HttpError, HttpSuccess } from "../../utils";
import { AdminService } from "./admin.service";
import { ErrorCodes } from "../../constants";
import { Pagination } from "../../types";

const MAX_PAGE_SIZE = 100;
const SUSPENSION_REASON_MAX_LENGTH = 500;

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

export class AdminController {
    constructor(private service: AdminService) {}

    listUsers = asyncHandler(async (req: Request, res: Response) => {
        const page = Math.max(1, parseInt(String(req.query.page)) || 1);
        const limit = Math.min(
            MAX_PAGE_SIZE,
            Math.max(1, parseInt(String(req.query.limit)) || 20)
        );
        const search =
            typeof req.query.search === "string" && req.query.search.trim()
                ? req.query.search.trim()
                : undefined;

        const { users, total } = await this.service.listUsers({
            page,
            limit,
            search
        });

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "Users fetched successfully",
                    { users },
                    req.meta,
                    buildPagination(page, limit, total)
                )
            );
    });

    suspendUser = asyncHandler(async (req: Request, res: Response) => {
        const reason =
            typeof req.body?.reason === "string" && req.body.reason.trim()
                ? req.body.reason.trim()
                : null;

        if (reason && reason.length > SUSPENSION_REASON_MAX_LENGTH) {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                "Input validations failed",
                [
                    {
                        field: "reason",
                        code: ErrorCodes.input.invalid.code,
                        message: `Reason must be ${SUSPENSION_REASON_MAX_LENGTH} characters or less`
                    }
                ]
            );
        }

        const user = await this.service.suspendUser(
            req.user!.id,
            String(req.params.id),
            reason
        );

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "User suspended successfully",
                    { user },
                    req.meta
                )
            );
    });

    unsuspendUser = asyncHandler(async (req: Request, res: Response) => {
        const user = await this.service.unsuspendUser(
            req.user!.id,
            String(req.params.id)
        );

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "User unsuspended successfully",
                    { user },
                    req.meta
                )
            );
    });

    changeRole = asyncHandler(async (req: Request, res: Response) => {
        const role = req.body?.role;
        if (role !== "user" && role !== "moderator" && role !== "admin") {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                "role must be 'user', 'moderator' or 'admin'",
                []
            );
        }

        const user = await this.service.changeRole(
            req.user!.id,
            String(req.params.id),
            role
        );

        return res
            .status(200)
            .json(new HttpSuccess(200, "Role updated", { user }, req.meta));
    });
}
