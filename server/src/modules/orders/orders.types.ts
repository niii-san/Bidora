import { DrizzleDB, pgSchema } from "../../db";

export type OrderRow = typeof pgSchema.ordersTable.$inferSelect;
export type OrderPaymentStatus = OrderRow["paymentStatus"];
export type OrderShippingStatus = OrderRow["shippingStatus"];
export type OrderStatus = OrderRow["status"];

/** A drizzle handle that works inside or outside a transaction. */
export type DbClient =
    | DrizzleDB
    | Parameters<Parameters<DrizzleDB["transaction"]>[0]>[0];

// Repository row after joining the listing (title + cover thumb) and both
// parties' names.
export interface JoinedOrderRow {
    order: OrderRow;
    listingTitle: string;
    thumbnailPath: string | null;
    buyerName: string;
    sellerName: string;
}

export interface OrderParty {
    id: string;
    fullName: string;
}

export interface OrderView {
    id: string;
    listing: { id: string; title: string; imageUrl: string | null };
    buyer: OrderParty;
    seller: OrderParty;
    finalPrice: number;
    paymentStatus: OrderPaymentStatus;
    shippingStatus: OrderShippingStatus;
    status: OrderStatus;
    trackingInfo: string | null;
    shippedAt: Date | null;
    deliveredAt: Date | null;
    completedAt: Date | null;
    createdAt: Date;
    /** the viewer's side of this order */
    role: "buyer" | "seller";
    /** true once the order is completed and the viewer may review */
    canReview: boolean;
}
