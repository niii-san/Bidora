import { Request, Response } from "express";
import { asyncHandler, HttpError, HttpSuccess } from "../../utils";
import { ErrorCodes } from "../../constants";
import { Pagination, ErrorDetail } from "../../types";
import { NotificationsService } from "./notifications.service";
import { NotificationType } from "./notifications.types";

const MAX_PAGE_SIZE = 50;

// Only the mutable events are valid preference keys; critical ones are always
// on and rejected here so the UI can't accidentally try to silence them.
const MUTABLE_TYPES: NotificationType[] = [
    "welcome",
    "outbid",
    "ending_soon",
    "auction_lost",
    "listing_approved",
    "listing_rejected",
    "seller_approved",
    "new_message",
    "order_placed",
    "review_received",
    "report_update"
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

function sanitizeMuted(value: unknown, field: string, errors: ErrorDetail[]) {
    if (value === undefined) return [];
    if (!Array.isArray(value)) {
        errors.push({
            field,
            code: ErrorCodes.input.invalid.code,
            message: `${field} must be an array`
        });
        return [];
    }
    const cleaned: string[] = [];
    for (const item of value) {
        if (
            typeof item === "string" &&
            MUTABLE_TYPES.includes(item as NotificationType) &&
            !cleaned.includes(item)
        ) {
            cleaned.push(item);
        }
    }
    return cleaned;
}

export class NotificationsController {
    constructor(private service: NotificationsService) {}

    list = asyncHandler(async (req: Request, res: Response) => {
        const page = Math.max(1, parseInt(String(req.query.page)) || 1);
        const limit = Math.min(
            MAX_PAGE_SIZE,
            Math.max(1, parseInt(String(req.query.limit)) || 20)
        );
        const unreadOnly = String(req.query.unread) === "1";

        const { notifications, unread, total } =
            await this.service.listForUser(
                req.user!.id,
                page,
                limit,
                unreadOnly
            );

        return res.status(200).json(
            new HttpSuccess(
                200,
                "Your notifications",
                { notifications, unread },
                req.meta,
                buildPagination(page, limit, total)
            )
        );
    });

    unreadCount = asyncHandler(async (req: Request, res: Response) => {
        const unread = await this.service.unreadCount(req.user!.id);
        return res
            .status(200)
            .json(new HttpSuccess(200, "Unread count", { unread }, req.meta));
    });

    markRead = asyncHandler(async (req: Request, res: Response) => {
        const ok = await this.service.markRead(
            req.user!.id,
            String(req.params.id)
        );
        if (!ok) {
            throw new HttpError(
                404,
                ErrorCodes.resource.notFound.code,
                "Notification not found",
                []
            );
        }
        return res
            .status(200)
            .json(new HttpSuccess(200, "Marked as read", { read: true }, req.meta));
    });

    markAllRead = asyncHandler(async (req: Request, res: Response) => {
        await this.service.markAllRead(req.user!.id);
        return res
            .status(200)
            .json(new HttpSuccess(200, "All marked as read", {}, req.meta));
    });

    getPreferences = asyncHandler(async (req: Request, res: Response) => {
        const preferences = await this.service.getPreferences(req.user!.id);
        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "Notification preferences",
                    { preferences, mutableTypes: MUTABLE_TYPES },
                    req.meta
                )
            );
    });

    updatePreferences = asyncHandler(async (req: Request, res: Response) => {
        const errors: ErrorDetail[] = [];
        const body = req.body ?? {};

        if (typeof body.emailEnabled !== "boolean") {
            errors.push({
                field: "emailEnabled",
                code: ErrorCodes.input.invalid.code,
                message: "emailEnabled must be a boolean"
            });
        }
        const mutedInApp = sanitizeMuted(body.mutedInApp, "mutedInApp", errors);
        const mutedEmail = sanitizeMuted(body.mutedEmail, "mutedEmail", errors);

        if (errors.length > 0) {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                "Invalid notification preferences",
                errors
            );
        }

        const preferences = await this.service.updatePreferences(
            req.user!.id,
            {
                emailEnabled: body.emailEnabled,
                mutedInApp: mutedInApp as NotificationType[],
                mutedEmail: mutedEmail as NotificationType[]
            }
        );

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "Preferences updated",
                    { preferences },
                    req.meta
                )
            );
    });
}
