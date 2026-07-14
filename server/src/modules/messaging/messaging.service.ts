import { v4 } from "uuid";
import { MessagingRepository } from "./messaging.repository";
import { OrderMessageView, ListingQuestionView } from "./messaging.types";
import { OrdersRepository } from "../orders/orders.repository";
import { ListingsRepository } from "../listings/listings.repository";
import { NotificationsService } from "../notifications/notifications.service";
import { HttpError } from "../../utils";
import { ErrorCodes } from "../../constants";

const MAX_MESSAGE = 2000;
const MAX_QA = 1000;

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

function requireText(raw: unknown, field: string, max: number): string {
    const value = typeof raw === "string" ? raw.trim() : "";
    if (!value) throw invalidError(field, `${field} is required`);
    if (value.length > max) {
        throw invalidError(field, `${field} must be at most ${max} characters`);
    }
    return value;
}

export class MessagingService {
    constructor(
        private readonly repository: MessagingRepository,
        private readonly ordersRepository: OrdersRepository,
        private readonly listingsRepository: ListingsRepository,
        private readonly notifications: NotificationsService
    ) {}

    // ---- order threads ----

    async listOrderMessages(
        userId: string,
        orderId: string
    ): Promise<OrderMessageView[]> {
        await this.requireOrderParty(userId, orderId);
        const rows = await this.repository.listOrderMessages(orderId);
        return rows.map((row) => ({ ...row, mine: row.senderId === userId }));
    }

    async postOrderMessage(
        userId: string,
        orderId: string,
        rawBody: unknown
    ): Promise<OrderMessageView> {
        const order = await this.requireOrderParty(userId, orderId);
        const body = requireText(rawBody, "body", MAX_MESSAGE);

        const id = v4();
        await this.repository.insertOrderMessage({
            id,
            orderId,
            senderId: userId,
            body
        });

        const recipientId =
            order.order.buyerId === userId
                ? order.order.sellerId
                : order.order.buyerId;
        await this.notifications.dispatch({
            userId: recipientId,
            type: "new_message",
            title: "New message about your order",
            body: `${body.slice(0, 140)}`,
            data: { orderId, url: `/orders/${orderId}` },
            ctaLabel: "Reply"
        });

        return {
            id,
            senderId: userId,
            senderName:
                order.order.buyerId === userId
                    ? order.buyerName
                    : order.sellerName,
            body,
            createdAt: new Date(),
            mine: true
        };
    }

    // ---- listing Q&A ----

    async listQuestions(listingId: string): Promise<ListingQuestionView[]> {
        return this.repository.listQuestions(listingId);
    }

    async askQuestion(
        userId: string,
        listingId: string,
        rawQuestion: unknown
    ): Promise<ListingQuestionView> {
        const listing = await this.listingsRepository.getListingById(listingId);
        if (!listing || !["active", "scheduled"].includes(listing.status)) {
            throw notFoundError("Listing not found");
        }
        if (listing.sellerId === userId) {
            throw forbiddenError("You can't ask a question on your own listing");
        }
        const question = requireText(rawQuestion, "question", MAX_QA);

        const id = v4();
        await this.repository.insertQuestion({
            id,
            listingId,
            askerId: userId,
            question
        });

        await this.notifications.dispatch({
            userId: listing.sellerId,
            type: "new_message",
            title: "New question on your listing",
            body: `"${listing.title}": ${question.slice(0, 140)}`,
            data: { listingId, url: `/listings/${listingId}` },
            ctaLabel: "Answer"
        });

        const asker = await this.listingsRepository.getSellerById(userId);
        return {
            id,
            askerId: userId,
            askerName: asker?.fullName ?? "Member",
            question,
            answer: null,
            answeredAt: null,
            createdAt: new Date()
        };
    }

    async answerQuestion(
        userId: string,
        questionId: string,
        rawAnswer: unknown
    ): Promise<ListingQuestionView> {
        const question = await this.repository.getQuestionById(questionId);
        if (!question) throw notFoundError("Question not found");

        const listing = await this.listingsRepository.getListingById(
            question.listingId
        );
        if (!listing) throw notFoundError("Listing not found");
        if (listing.sellerId !== userId) {
            throw forbiddenError("Only the seller can answer this question");
        }
        const answer = requireText(rawAnswer, "answer", MAX_QA);

        await this.repository.answerQuestion(questionId, answer);

        await this.notifications.dispatch({
            userId: question.askerId,
            type: "new_message",
            title: "The seller answered your question",
            body: `"${listing.title}": ${answer.slice(0, 140)}`,
            data: {
                listingId: question.listingId,
                url: `/listings/${question.listingId}`
            },
            ctaLabel: "View answer"
        });

        const asker = await this.listingsRepository.getSellerById(
            question.askerId
        );
        return {
            id: question.id,
            askerId: question.askerId,
            askerName: asker?.fullName ?? "Member",
            question: question.question,
            answer,
            answeredAt: new Date(),
            createdAt: question.createdAt
        };
    }

    private async requireOrderParty(userId: string, orderId: string) {
        const order = await this.ordersRepository.getById(orderId);
        if (!order) throw notFoundError("Order not found");
        if (
            order.order.buyerId !== userId &&
            order.order.sellerId !== userId
        ) {
            throw forbiddenError("You are not part of this order");
        }
        return order;
    }
}
