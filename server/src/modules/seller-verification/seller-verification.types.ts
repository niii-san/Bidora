import { pgSchema } from "../../db";

export type VerificationRow =
    typeof pgSchema.sellerVerificationsTable.$inferSelect;

export type KycDocumentType = VerificationRow["documentType"];
export type VerificationStatus = VerificationRow["status"];

export const KYC_DOCUMENT_TYPES = [
    "citizenship",
    "passport",
    "driver_license",
    "national_id"
] as const;

// What the submitting user sees about their own verification —
// documentPath stays server-side
export interface VerificationView {
    id: string;
    documentType: KycDocumentType;
    status: VerificationStatus;
    rejectionReason: string | null;
    createdAt: Date;
    reviewedAt: Date | null;
}

export interface VerificationReviewItem extends VerificationView {
    user: {
        id: string;
        fullName: string;
        emailAddress: string;
        avatarUrl: string | null;
    };
}

export interface ListVerificationsQuery {
    status: VerificationStatus;
    page: number;
    limit: number;
}
