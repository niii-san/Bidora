import { v4 } from "uuid";
import { DisputesRepository } from "./disputes.repository";
import {
    DISPUTE_REASONS,
    DisputeReason,
    DisputeStatus,
    DisputeView
} from "./disputes.types";
import { OrdersRepository } from "../orders/orders.repository";
import { NotificationsService } from "../notifications/notifications.service";
import { HttpError } from "../../utils";
import { ErrorCodes } from "../../constants";
import { AuthUser } from "../../types";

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

function conflictError(message: string) {
    return new HttpError(
        409,
        ErrorCodes.resource.alreadyExists.code,
        message,
        []
    );
}

type OrderRow = NonNullable<
    Awaited<ReturnType<OrdersRepository["getById"]>>
>;
type DisputeRow = NonNullable<
    Awaited<ReturnType<DisputesRepository["getById"]>>
>;

export class DisputesService {
    constructor(
        private readonly repository: DisputesRepository,
        private readonly ordersRepository: OrdersRepository,
        private readonly notifications: NotificationsService
    ) {}

    async openDispute(
        user: AuthUser,
        orderId: string,
        rawReason: unknown,
        rawDetails: unknown
    ): Promise<DisputeView> {
        const order = await this.ordersRepository.getById(orderId);
        if (!order) throw notFoundError("Order not found");
        const isBuyer = order.order.buyerId === user.id;
        const isSeller = order.order.sellerId === user.id;
        if (!isBuyer && !isSeller) {
            throw forbiddenError("You are not part of this order");
        }

        if (
            typeof rawReason !== "string" ||
            !DISPUTE_REASONS.includes(rawReason as DisputeReason)
        ) {
            throw invalidError("reason", "Invalid dispute reason");
        }
        const details =
            typeof rawDetails === "string" ? rawDetails.trim() : "";
        if (!details) throw invalidError("details", "Details are required");

        const existing = await this.repository.getByOrderId(orderId);
        if (existing) {
            throw conflictError("A dispute is already open on this order");
        }

        const id = v4();
        await this.repository.create({
            id,
            orderId,
            openedBy: user.id,
            reason: rawReason as DisputeReason,
            details: details.slice(0, 2000)
        });

        await this.repository.insertAuditLog({
            id: v4(),
            actorId: user.id,
            action: "dispute.open",
            targetType: "order",
            targetId: orderId,
            details: { disputeId: id, reason: rawReason }
        });

        // let the other party know
        const counterpartyId = isBuyer
            ? order.order.sellerId
            : order.order.buyerId;
        await this.notifications.dispatch({
            userId: counterpartyId,
            type: "dispute_update",
            title: "A dispute was opened on your order",
            body: `A dispute was opened on "${order.listingTitle}". An admin will review it.`,
            data: { orderId, url: `/orders/${orderId}` },
            ctaLabel: "View order"
        });

        return this.buildView(
            {
                id,
                orderId,
                openedBy: user.id,
                reason: rawReason as DisputeReason,
                details: details.slice(0, 2000),
                status: "open",
                resolutionNote: null,
                resolvedBy: null,
                resolvedAt: null,
                createdAt: new Date(),
                updatedAt: new Date()
            },
            order
        );
    }

    async getForOrder(
        userId: string,
        orderId: string
    ): Promise<DisputeView | null> {
        const order = await this.ordersRepository.getById(orderId);
        if (!order) throw notFoundError("Order not found");
        if (
            order.order.buyerId !== userId &&
            order.order.sellerId !== userId
        ) {
            throw forbiddenError("You are not part of this order");
        }
        const dispute = await this.repository.getByOrderId(orderId);
        return dispute ? this.buildView(dispute, order) : null;
    }

    async listDisputes(
        status: DisputeStatus | undefined,
        page: number,
        limit: number
    ): Promise<{ disputes: DisputeView[]; total: number }> {
        const { rows, total } = await this.repository.list(status, page, limit);
        const disputes = rows.map((row) => ({
            id: row.dispute.id,
            orderId: row.dispute.orderId,
            listing: { id: row.listingId, title: row.listingTitle },
            openedBy: { id: row.dispute.openedBy, fullName: row.openerName },
            reason: row.dispute.reason,
            details: row.dispute.details,
            status: row.dispute.status,
            resolutionNote: row.dispute.resolutionNote,
            resolvedAt: row.dispute.resolvedAt,
            createdAt: row.dispute.createdAt
        }));
        return { disputes, total };
    }

    async updateDispute(
        actor: AuthUser,
        id: string,
        status: DisputeStatus,
        note: string | null
    ): Promise<DisputeView> {
        const dispute = await this.repository.getById(id);
        if (!dispute) throw notFoundError("Dispute not found");
        if (dispute.status === "resolved" || dispute.status === "rejected") {
            throw conflictError(`This dispute was already ${dispute.status}`);
        }
        if (
            status !== "under_review" &&
            status !== "resolved" &&
            status !== "rejected"
        ) {
            throw invalidError("status", "Invalid dispute status");
        }

        const resolved = status === "resolved" || status === "rejected";
        const updated = await this.repository.updateStatus(
            id,
            status,
            resolved ? actor.id : null,
            note,
            resolved
        );
        if (!updated) throw notFoundError("Dispute not found");

        await this.repository.insertAuditLog({
            id: v4(),
            actorId: actor.id,
            action: `dispute.${status}`,
            targetType: "dispute",
            targetId: id,
            details: { orderId: dispute.orderId, note }
        });

        const order = await this.ordersRepository.getById(dispute.orderId);
        if (order) {
            const bodyByStatus: Record<DisputeStatus, string> = {
                open: "Your dispute is open.",
                under_review: "An admin is now reviewing your dispute.",
                resolved: "Your dispute has been resolved.",
                rejected: "Your dispute was reviewed and closed."
            };
            const body = note
                ? `${bodyByStatus[status]} ${note}`
                : bodyByStatus[status];
            await this.notifications.dispatchMany(
                [order.order.buyerId, order.order.sellerId],
                {
                    type: "dispute_update",
                    title: "Dispute update",
                    body: `"${order.listingTitle}": ${body}`,
                    data: {
                        orderId: dispute.orderId,
                        url: `/orders/${dispute.orderId}`
                    },
                    ctaLabel: "View order"
                }
            );
        }

        return order
            ? this.buildView(updated, order)
            : this.buildViewMinimal(updated);
    }

    private buildView(dispute: DisputeRow, order: OrderRow): DisputeView {
        const openerName =
            dispute.openedBy === order.order.buyerId
                ? order.buyerName
                : order.sellerName;
        return {
            id: dispute.id,
            orderId: dispute.orderId,
            listing: {
                id: order.order.listingId,
                title: order.listingTitle
            },
            openedBy: { id: dispute.openedBy, fullName: openerName },
            reason: dispute.reason,
            details: dispute.details,
            status: dispute.status,
            resolutionNote: dispute.resolutionNote,
            resolvedAt: dispute.resolvedAt,
            createdAt: dispute.createdAt
        };
    }

    private buildViewMinimal(dispute: DisputeRow): DisputeView {
        return {
            id: dispute.id,
            orderId: dispute.orderId,
            listing: { id: "", title: "(order)" },
            openedBy: { id: dispute.openedBy, fullName: "" },
            reason: dispute.reason,
            details: dispute.details,
            status: dispute.status,
            resolutionNote: dispute.resolutionNote,
            resolvedAt: dispute.resolvedAt,
            createdAt: dispute.createdAt
        };
    }
}
