export type DisputeReason =
    | "item_not_received"
    | "not_as_described"
    | "payment_issue"
    | "other";

export type DisputeStatus =
    | "open"
    | "under_review"
    | "resolved"
    | "rejected";

export const DISPUTE_REASONS: DisputeReason[] = [
    "item_not_received",
    "not_as_described",
    "payment_issue",
    "other"
];

export interface DisputeView {
    id: string;
    orderId: string;
    listing: { id: string; title: string };
    openedBy: { id: string; fullName: string };
    reason: DisputeReason;
    details: string;
    status: DisputeStatus;
    resolutionNote: string | null;
    resolvedAt: Date | null;
    createdAt: Date;
}
