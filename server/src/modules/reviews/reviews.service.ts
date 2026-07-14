import { v4 } from "uuid";
import { ReviewsRepository } from "./reviews.repository";
import {
    RatingSummary,
    ReviewAuthorRole,
    ReviewView
} from "./reviews.types";
import { OrdersRepository } from "../orders/orders.repository";
import { NotificationsService } from "../notifications/notifications.service";
import { HttpError } from "../../utils";
import { ErrorCodes } from "../../constants";

type JoinedReview = Awaited<
    ReturnType<ReviewsRepository["listByOrder"]>
>[number];

function invalidError(field: string, message: string) {
    return new HttpError(400, ErrorCodes.input.invalid.code, message, [
        { field, code: ErrorCodes.input.invalid.code, message }
    ]);
}

function notFoundError(message: string) {
    return new HttpError(404, ErrorCodes.resource.notFound.code, message, []);
}

function forbiddenError(message: string) {
    return new HttpError(403, ErrorCodes.auth.forbidden.code, message, []);
}

function toView(row: JoinedReview): ReviewView {
    return {
        id: row.id,
        orderId: row.orderId,
        author: { id: row.authorId, fullName: row.authorName },
        subjectId: row.subjectId,
        authorRole: row.authorRole as ReviewAuthorRole,
        rating: row.rating,
        comment: row.comment,
        createdAt: row.createdAt
    };
}

export class ReviewsService {
    constructor(
        private readonly repository: ReviewsRepository,
        private readonly ordersRepository: OrdersRepository,
        private readonly notifications: NotificationsService
    ) {}

    async createReview(
        userId: string,
        orderId: string,
        rawRating: unknown,
        rawComment: unknown
    ): Promise<ReviewView> {
        const order = await this.ordersRepository.getById(orderId);
        if (!order) throw notFoundError("Order not found");

        const isBuyer = order.order.buyerId === userId;
        const isSeller = order.order.sellerId === userId;
        if (!isBuyer && !isSeller) {
            throw forbiddenError("You are not part of this order");
        }
        if (order.order.status !== "completed") {
            throw new HttpError(
                409,
                ErrorCodes.resource.alreadyExists.code,
                "You can only review an order once it is completed",
                []
            );
        }

        const rating = Number(rawRating);
        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            throw invalidError("rating", "Rating must be a whole number 1–5");
        }
        const comment =
            typeof rawComment === "string" && rawComment.trim()
                ? rawComment.trim().slice(0, 1000)
                : null;

        const existing = await this.repository.getByOrderAndAuthor(
            orderId,
            userId
        );
        if (existing) {
            throw new HttpError(
                409,
                ErrorCodes.resource.alreadyExists.code,
                "You have already reviewed this order",
                []
            );
        }

        const subjectId = isBuyer ? order.order.sellerId : order.order.buyerId;
        const authorRole: ReviewAuthorRole = isBuyer ? "buyer" : "seller";
        const id = v4();
        // insert + bump the subject's denormalized rating aggregate atomically
        await this.repository.transaction(async (tx) => {
            await this.repository.create(
                {
                    id,
                    orderId,
                    authorId: userId,
                    subjectId,
                    authorRole,
                    rating,
                    comment
                },
                tx
            );
            await this.repository.addToUserRating(subjectId, rating, tx);
        });

        await this.notifications.dispatch({
            userId: subjectId,
            type: "review_received",
            title: `You received a ${rating}-star review`,
            body: comment
                ? `On "${order.listingTitle}": ${comment.slice(0, 140)}`
                : `A ${rating}-star review on "${order.listingTitle}".`,
            data: { url: `/users/${subjectId}` },
            ctaLabel: "View reviews"
        });

        return {
            id,
            orderId,
            author: {
                id: userId,
                fullName: isBuyer ? order.buyerName : order.sellerName
            },
            subjectId,
            authorRole,
            rating,
            comment,
            createdAt: new Date()
        };
    }

    async listOrderReviews(
        userId: string,
        orderId: string
    ): Promise<{ reviews: ReviewView[]; mine: ReviewView | null }> {
        const order = await this.ordersRepository.getById(orderId);
        if (!order) throw notFoundError("Order not found");
        if (
            order.order.buyerId !== userId &&
            order.order.sellerId !== userId
        ) {
            throw forbiddenError("You are not part of this order");
        }

        const rows = await this.repository.listByOrder(orderId);
        const reviews = rows.map(toView);
        const mine = reviews.find((r) => r.author.id === userId) ?? null;
        return { reviews, mine };
    }

    async listUserReviews(
        subjectId: string,
        page: number,
        limit: number
    ): Promise<{
        reviews: ReviewView[];
        summary: RatingSummary;
        total: number;
    }> {
        const [{ rows, total }, summary] = await Promise.all([
            this.repository.listBySubject(subjectId, page, limit),
            this.repository.ratingSummary(subjectId)
        ]);
        return { reviews: rows.map(toView), summary, total };
    }

    ratingSummary(subjectId: string): Promise<RatingSummary> {
        return this.repository.ratingSummary(subjectId);
    }
}
