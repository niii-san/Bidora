import { Request, Response } from "express";
import { asyncHandler, HttpSuccess } from "../../utils";
import { Pagination } from "../../types";
import { OrdersService } from "./orders.service";

const MAX_PAGE_SIZE = 40;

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

export class OrdersController {
    constructor(private service: OrdersService) {}

    list = asyncHandler(async (req: Request, res: Response) => {
        const page = Math.max(1, parseInt(String(req.query.page)) || 1);
        const limit = Math.min(
            MAX_PAGE_SIZE,
            Math.max(1, parseInt(String(req.query.limit)) || 20)
        );

        const { orders, total } = await this.service.listForUser(
            req.user!.id,
            page,
            limit
        );

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "Your orders",
                    { orders },
                    req.meta,
                    buildPagination(page, limit, total)
                )
            );
    });

    getOne = asyncHandler(async (req: Request, res: Response) => {
        const order = await this.service.getForUser(
            req.user!.id,
            String(req.params.id)
        );
        return res
            .status(200)
            .json(new HttpSuccess(200, "Order", { order }, req.meta));
    });

    ship = asyncHandler(async (req: Request, res: Response) => {
        const raw = req.body?.trackingInfo;
        const trackingInfo =
            typeof raw === "string" && raw.trim()
                ? raw.trim().slice(0, 300)
                : null;

        const order = await this.service.markShipped(
            req.user!.id,
            String(req.params.id),
            trackingInfo
        );
        return res
            .status(200)
            .json(new HttpSuccess(200, "Marked as shipped", { order }, req.meta));
    });

    deliver = asyncHandler(async (req: Request, res: Response) => {
        const order = await this.service.markDelivered(
            req.user!.id,
            String(req.params.id)
        );
        return res
            .status(200)
            .json(
                new HttpSuccess(200, "Delivery confirmed", { order }, req.meta)
            );
    });
}
