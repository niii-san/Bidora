export type ReportTargetType = "listing" | "user";

export type ReportReason =
    | "prohibited_item"
    | "counterfeit"
    | "fraud_scam"
    | "inappropriate"
    | "spam"
    | "harassment"
    | "other";

export type ReportStatus = "open" | "reviewing" | "resolved" | "dismissed";

export const REPORT_REASONS: ReportReason[] = [
    "prohibited_item",
    "counterfeit",
    "fraud_scam",
    "inappropriate",
    "spam",
    "harassment",
    "other"
];

export interface ReportView {
    id: string;
    reporter: { id: string; fullName: string };
    targetType: ReportTargetType;
    targetId: string;
    targetLabel: string;
    reason: ReportReason;
    details: string | null;
    status: ReportStatus;
    resolutionNote: string | null;
    resolvedAt: Date | null;
    createdAt: Date;
}
