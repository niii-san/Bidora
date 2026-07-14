// Mirrors notificationTypeEnum in src/db/schema/notifications.ts
export type NotificationType =
    | "welcome"
    | "outbid"
    | "ending_soon"
    | "auction_won"
    | "auction_lost"
    | "listing_approved"
    | "listing_rejected"
    | "seller_approved"
    | "seller_rejected"
    | "new_message"
    | "dispute_update"
    | "payment_status_changed"
    | "order_placed"
    | "review_received"
    | "report_update";

// Deep-link context stored on each notification. `url` is a client-relative
// path the bell/dropdown navigates to and the email CTA links to.
export interface NotificationData {
    url?: string;
    listingId?: string;
    orderId?: string;
    [key: string]: unknown;
}

// Serialized shape returned to the client and pushed over the socket.
export interface NotificationView {
    id: string;
    type: NotificationType;
    title: string;
    body: string;
    data: NotificationData | null;
    read: boolean;
    createdAt: string;
}

export interface NotificationPreferences {
    emailEnabled: boolean;
    mutedInApp: NotificationType[];
    mutedEmail: NotificationType[];
}

// What callers hand to NotificationsService.dispatch(). `data.url` powers
// both the in-app click-through and the email CTA.
export interface DispatchInput {
    userId: string;
    type: NotificationType;
    title: string;
    body: string;
    data?: NotificationData | null;
    ctaLabel?: string;
}
