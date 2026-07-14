import { Request, Response } from "express";
import { asyncHandler, HttpSuccess } from "../../utils";
import { Pagination } from "../../types";
import { ReviewsService } from "./reviews.service";

const MAX_PAGE_SIZE = 30;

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

export class ReviewsController {
    constructor(private service: ReviewsService) {}

    createOrderReview = asyncHandler(async (req: Request, res: Response) => {
        const review = await this.service.createReview(
            req.user!.id,
            String(req.params.id),
            req.body?.rating,
            req.body?.comment
        );
        return res
            .status(201)
            .json(new HttpSuccess(201, "Review posted", { review }, req.meta));
    });

    listOrderReviews = asyncHandler(async (req: Request, res: Response) => {
        const { reviews, mine } = await this.service.listOrderReviews(
            req.user!.id,
            String(req.params.id)
        );
        return res
            .status(200)
            .json(
                new HttpSuccess(200, "Reviews", { reviews, mine }, req.meta)
            );
    });

    listUserReviews = asyncHandler(async (req: Request, res: Response) => {
        const page = Math.max(1, parseInt(String(req.query.page)) || 1);
        const limit = Math.min(
            MAX_PAGE_SIZE,
            Math.max(1, parseInt(String(req.query.limit)) || 10)
        );

        const { reviews, summary, total } = await this.service.listUserReviews(
            String(req.params.id),
            page,
            limit
        );

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "User reviews",
                    { reviews, summary },
                    req.meta,
                    buildPagination(page, limit, total)
                )
            );
    });
}
