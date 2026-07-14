import { v4 } from "uuid";
import { OrdersRepository } from "./orders.repository";
import {
    DbClient,
    JoinedOrderRow,
    OrderRow,
    OrderView
} from "./orders.types";
import { HttpError } from "../../utils";
import { ErrorCodes } from "../../constants";
import { NotificationsService } from "../notifications/notifications.service";

function orderNotFoundError() {
    return new HttpError(
        404,
        ErrorCodes.resource.notFound.code,
        "Order not found",
        []
    );
}

function forbiddenError(message: string) {
    return new HttpError(403, ErrorCodes.auth.forbidden.code, message, []);
}

function conflictError(message: string) {
    return new HttpError(
        409,
        ErrorCodes.resource.alreadyExists.code,
        message,
        []
    );
}

function toView(row: JoinedOrderRow, viewerId: string): OrderView {
    const { order } = row;
    const role = order.sellerId === viewerId ? "seller" : "buyer";
    return {
        id: order.id,
        listing: {
            id: order.listingId,
            title: row.listingTitle,
            imageUrl: row.thumbnailPath
                ? `/static/images/listings/${row.thumbnailPath}`
                : null
        },
        buyer: { id: order.buyerId, fullName: row.buyerName },
        seller: { id: order.sellerId, fullName: row.sellerName },
        finalPrice: order.finalPrice,
        paymentStatus: order.paymentStatus,
        shippingStatus: order.shippingStatus,
        status: order.status,
        trackingInfo: order.trackingInfo,
        shippedAt: order.shippedAt,
        deliveredAt: order.deliveredAt,
        completedAt: order.completedAt,
        createdAt: order.createdAt,
        role,
        canReview: order.status === "completed"
    };
}

export class OrdersService {
    constructor(
        private readonly repository: OrdersRepository,
        private readonly notifications: NotificationsService
    ) {}

    // ---- transactional primitives (called from the wallet flow) ----

    /**
     * Creates the order for a freshly-closed sale, inside the same tx that
     * captured the escrow. Returns the new order id so the caller can deep
     * link the seller's "item sold" notification.
     */
    async createForSale(
        tx: DbClient,
        params: {
            listingId: string;
            buyerId: string;
            sellerId: string;
            escrowId: string;
            amount: number;
        }
    ): Promise<string> {
        const id = v4();
        await this.repository.create(
            {
                id,
                listingId: params.listingId,
                buyerId: params.buyerId,
                sellerId: params.sellerId,
                escrowId: params.escrowId,
                finalPrice: params.amount
            },
            tx
        );
        return id;
    }

    /**
     * Reflects an escrow decision onto the order, inside the resolving tx:
     * released ⇒ completed (unlocks reviews), refunded ⇒ cancelled. Returns
     * the updated row so the caller can notify post-commit.
     */
    async applyEscrowDecision(
        tx: DbClient,
        escrowId: string,
        decision: "released" | "refunded"
    ): Promise<OrderRow | undefined> {
        const order = await this.repository.getByEscrowId(escrowId, tx);
        if (!order) return undefined;

        const now = new Date();
        const patch: Partial<OrderRow> =
            decision === "released"
                ? { status: "completed", completedAt: now }
                : {
                      status: "cancelled",
                      paymentStatus: "refunded",
                      cancelledAt: now
                  };
        return this.repository.update(order.id, patch, tx);
    }

    // ---- read + fulfilment API ----

    async listForUser(userId: string, page: number, limit: number) {
        const { rows, total } = await this.repository.listForUser(
            userId,
            page,
            limit
        );
        return { orders: rows.map((row) => toView(row, userId)), total };
    }

    async getForUser(userId: string, id: string): Promise<OrderView> {
        const row = await this.requireParty(userId, id);
        return toView(row, userId);
    }

    /** Seller marks the item shipped (optionally with tracking details). */
    async markShipped(
        userId: string,
        id: string,
        trackingInfo: string | null
    ): Promise<OrderView> {
        const row = await this.requireParty(userId, id);
        if (row.order.sellerId !== userId) {
            throw forbiddenError("Only the seller can update shipping");
        }
        if (row.order.shippingStatus !== "not_shipped") {
            throw conflictError("This order has already been shipped");
        }
        if (row.order.status === "cancelled") {
            throw conflictError("This order was cancelled");
        }

        const updated = await this.repository.update(id, {
            shippingStatus: "shipped",
            shippedAt: new Date(),
            trackingInfo
        });
        if (!updated) throw orderNotFoundError();

        await this.notifications.dispatch({
            userId: row.order.buyerId,
            type: "order_placed",
            title: "Your item is on the way",
            body: `The seller marked "${row.listingTitle}" as shipped${trackingInfo ? ` — ${trackingInfo}` : ""}.`,
            data: { orderId: id, url: `/orders/${id}` },
            ctaLabel: "Track order"
        });

        return this.getForUser(userId, id);
    }

    /** Buyer confirms the item arrived. */
    async markDelivered(userId: string, id: string): Promise<OrderView> {
        const row = await this.requireParty(userId, id);
        if (row.order.buyerId !== userId) {
            throw forbiddenError("Only the buyer can confirm delivery");
        }
        if (row.order.shippingStatus !== "shipped") {
            throw conflictError(
                "This order can't be confirmed delivered yet"
            );
        }

        const updated = await this.repository.update(id, {
            shippingStatus: "delivered",
            deliveredAt: new Date()
        });
        if (!updated) throw orderNotFoundError();

        await this.notifications.dispatch({
            userId: row.order.sellerId,
            type: "order_placed",
            title: "Delivery confirmed",
            body: `The buyer confirmed delivery of "${row.listingTitle}". Funds are released to you once the sale settles.`,
            data: { orderId: id, url: `/orders/${id}` },
            ctaLabel: "View order"
        });

        return this.getForUser(userId, id);
    }

    private async requireParty(
        userId: string,
        id: string
    ): Promise<JoinedOrderRow> {
        const row = await this.repository.getById(id);
        if (!row) throw orderNotFoundError();
        if (
            row.order.buyerId !== userId &&
            row.order.sellerId !== userId
        ) {
            throw forbiddenError("You are not part of this order");
        }
        return row;
    }
}
