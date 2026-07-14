import { v4 } from "uuid";
import { SellerVerificationRepository } from "./seller-verification.repository";
import {
    KycDocumentType,
    ListVerificationsQuery,
    VerificationReviewItem,
    VerificationRow,
    VerificationView
} from "./seller-verification.types";
import { HttpError, avatarUrlFor } from "../../utils";
import { AppRequirements, ErrorCodes } from "../../constants";
import {
    StorageDirs,
    processAndStoreImage,
    resolveStoredFile
} from "../../lib";
import { NotificationsService } from "../notifications/notifications.service";

function toVerificationView(row: VerificationRow): VerificationView {
    return {
        id: row.id,
        documentType: row.documentType,
        status: row.status,
        rejectionReason: row.rejectionReason,
        createdAt: row.createdAt,
        reviewedAt: row.reviewedAt
    };
}

function verificationNotFoundError() {
    return new HttpError(
        404,
        ErrorCodes.resource.notFound.code,
        "Verification request not found",
        []
    );
}

export class SellerVerificationService {
    constructor(
        private readonly repository: SellerVerificationRepository,
        private readonly notifications: NotificationsService
    ) {}

    async submitVerification(
        userId: string,
        documentType: KycDocumentType,
        documentBuffer: Buffer
    ): Promise<VerificationView> {
        const user = await this.repository.getUserById(userId);
        if (!user) {
            throw new HttpError(
                401,
                ErrorCodes.auth.unauthorized.code,
                "Account no longer exists",
                []
            );
        }

        if (user.sellerVerifiedAt) {
            throw new HttpError(
                409,
                ErrorCodes.resource.alreadyExists.code,
                "You are already a verified seller",
                []
            );
        }

        const pending =
            await this.repository.getPendingVerificationForUser(userId);
        if (pending) {
            throw new HttpError(
                409,
                ErrorCodes.resource.alreadyExists.code,
                "You already have a verification request under review",
                []
            );
        }

        const documentPath = await processAndStoreImage(
            documentBuffer,
            StorageDirs.kyc,
            {
                maxDimension:
                    AppRequirements.media.kycDocument.maxDimension.value,
                quality: 90
            }
        );

        const verification = await this.repository.createVerification({
            id: v4(),
            userId,
            documentType,
            documentPath
        });

        return toVerificationView(verification);
    }

    async getMyVerification(
        userId: string
    ): Promise<VerificationView | null> {
        const latest =
            await this.repository.getLatestVerificationForUser(userId);
        return latest ? toVerificationView(latest) : null;
    }

    async listVerifications(query: ListVerificationsQuery) {
        const { rows, total } = await this.repository.listVerifications(query);
        const verifications: VerificationReviewItem[] = rows.map(
            ({ verification, user }) => ({
                ...toVerificationView(verification),
                user: {
                    id: user.id,
                    fullName: user.fullName,
                    emailAddress: user.emailAddress,
                    avatarUrl: avatarUrlFor(user.avatarPath)
                }
            })
        );
        return { verifications, total };
    }

    async approveVerification(
        reviewerId: string,
        verificationId: string
    ): Promise<VerificationView> {
        const verification = await this.requirePending(verificationId);

        const reviewedAt = new Date();
        const updated = await this.repository.setVerificationStatus(
            verification.id,
            {
                status: "approved",
                rejectionReason: null,
                reviewedBy: reviewerId,
                reviewedAt
            }
        );
        if (!updated) throw verificationNotFoundError();

        await this.repository.markUserSellerVerified(
            verification.userId,
            reviewedAt
        );

        await this.notifications.dispatch({
            userId: verification.userId,
            type: "seller_approved",
            title: "You're verified to sell",
            body: "Your seller verification was approved. You can now create listings and sell on Bidora.",
            data: { url: "/sell" },
            ctaLabel: "Create a listing"
        });

        return toVerificationView(updated);
    }

    async rejectVerification(
        reviewerId: string,
        verificationId: string,
        reason: string
    ): Promise<VerificationView> {
        const verification = await this.requirePending(verificationId);

        const updated = await this.repository.setVerificationStatus(
            verification.id,
            {
                status: "rejected",
                rejectionReason: reason,
                reviewedBy: reviewerId,
                reviewedAt: new Date()
            }
        );
        if (!updated) throw verificationNotFoundError();

        await this.notifications.dispatch({
            userId: verification.userId,
            type: "seller_rejected",
            title: "Seller verification needs attention",
            body: `Your seller verification was not approved. Reason: ${reason}`,
            data: { url: "/settings/verification" },
            ctaLabel: "Resubmit"
        });

        return toVerificationView(updated);
    }

    /** Absolute path of the private KYC document, for auth-gated streaming. */
    async getDocumentFilePath(verificationId: string): Promise<string> {
        const verification =
            await this.repository.getVerificationById(verificationId);
        if (!verification) throw verificationNotFoundError();
        return resolveStoredFile(StorageDirs.kyc, verification.documentPath);
    }

    private async requirePending(id: string): Promise<VerificationRow> {
        const verification = await this.repository.getVerificationById(id);
        if (!verification) throw verificationNotFoundError();
        if (verification.status !== "pending") {
            throw new HttpError(
                409,
                ErrorCodes.resource.alreadyExists.code,
                `This verification request was already ${verification.status}`,
                []
            );
        }
        return verification;
    }
}
