import { Request, Response } from "express";
import { asyncHandler, HttpSuccess } from "../../utils";
import { WatchlistService } from "./watchlist.service";
import { Pagination } from "../../types";

const MAX_PAGE_SIZE = 60;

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

export class WatchlistController {
    constructor(private service: WatchlistService) {}

    watch = asyncHandler(async (req: Request, res: Response) => {
        const state = await this.service.watch(
            req.user!,
            String(req.params.id)
        );
        return res
            .status(200)
            .json(new HttpSuccess(200, "Added to watchlist", state, req.meta));
    });

    unwatch = asyncHandler(async (req: Request, res: Response) => {
        const state = await this.service.unwatch(
            req.user!,
            String(req.params.id)
        );
        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "Removed from watchlist",
                    state,
                    req.meta
                )
            );
    });

    getState = asyncHandler(async (req: Request, res: Response) => {
        const state = await this.service.watchState(
            req.user ?? null,
            String(req.params.id)
        );
        return res
            .status(200)
            .json(new HttpSuccess(200, "Watch state", state, req.meta));
    });

    getMine = asyncHandler(async (req: Request, res: Response) => {
        const page = Math.max(1, parseInt(String(req.query.page)) || 1);
        const limit = Math.min(
            MAX_PAGE_SIZE,
            Math.max(1, parseInt(String(req.query.limit)) || 24)
        );

        const { listings, total } = await this.service.myWatchlist(
            req.user!.id,
            page,
            limit
        );

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "Your watchlist",
                    { listings },
                    req.meta,
                    buildPagination(page, limit, total)
                )
            );
    });
}
