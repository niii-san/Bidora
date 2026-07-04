import { Request, Response } from "express";
import { asyncHandler, HttpError, HttpSuccess } from "../../utils";
import { SellerVerificationService } from "./seller-verification.service";
import { ErrorCodes } from "../../constants";
import { Pagination } from "../../types";
import {
    KYC_DOCUMENT_TYPES,
    KycDocumentType,
    VerificationStatus
} from "./seller-verification.types";

const MAX_PAGE_SIZE = 100;
const REJECTION_REASON_MAX_LENGTH = 500;
const STATUSES: VerificationStatus[] = ["pending", "approved", "rejected"];

function buildPagination(
    page: number,
    limit: number,
    total: number
): Pagination {
    const totalPages = Math.max(1, Math.ceil(total / limit));
    return {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
    };
}

export class SellerVerificationController {
    constructor(private service: SellerVerificationService) {}

    submit = asyncHandler(async (req: Request, res: Response) => {
        const documentType = String(req.body?.documentType ?? "");

        if (!KYC_DOCUMENT_TYPES.includes(documentType as KycDocumentType)) {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                "Input validations failed",
                [
                    {
                        field: "documentType",
                        code: ErrorCodes.input.invalid.code,
                        message: `documentType must be one of: ${KYC_DOCUMENT_TYPES.join(", ")}`
                    }
                ]
            );
        }

        if (!req.file) {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                "Input validations failed",
                [
                    {
                        field: "document",
                        code: ErrorCodes.input.invalid.code,
                        message: "A document image is required"
                    }
                ]
            );
        }

        const verification = await this.service.submitVerification(
            req.user!.id,
            documentType as KycDocumentType,
            req.file.buffer
        );

        return res
            .status(201)
            .json(
                new HttpSuccess(
                    201,
                    "Verification request submitted",
                    { verification },
                    req.meta
                )
            );
    });

    getMine = asyncHandler(async (req: Request, res: Response) => {
        const verification = await this.service.getMyVerification(
            req.user!.id
        );

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "Verification status",
                    { verification },
                    req.meta
                )
            );
    });

    list = asyncHandler(async (req: Request, res: Response) => {
        const statusParam = String(req.query.status ?? "pending");
        if (!STATUSES.includes(statusParam as VerificationStatus)) {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                `status must be one of: ${STATUSES.join(", ")}`,
                []
            );
        }
        const page = Math.max(1, parseInt(String(req.query.page)) || 1);
        const limit = Math.min(
            MAX_PAGE_SIZE,
            Math.max(1, parseInt(String(req.query.limit)) || 20)
        );

        const { verifications, total } = await this.service.listVerifications({
            status: statusParam as VerificationStatus,
            page,
            limit
        });

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "Verification requests",
                    { verifications },
                    req.meta,
                    buildPagination(page, limit, total)
                )
            );
    });

    approve = asyncHandler(async (req: Request, res: Response) => {
        const verification = await this.service.approveVerification(
            req.user!.id,
            String(req.params.id)
        );

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "Verification approved",
                    { verification },
                    req.meta
                )
            );
    });

    reject = asyncHandler(async (req: Request, res: Response) => {
        const reason = String(req.body?.reason ?? "").trim();
        if (!reason || reason.length > REJECTION_REASON_MAX_LENGTH) {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                "Input validations failed",
                [
                    {
                        field: "reason",
                        code: ErrorCodes.input.invalid.code,
                        message: `A rejection reason is required (max ${REJECTION_REASON_MAX_LENGTH} characters)`
                    }
                ]
            );
        }

        const verification = await this.service.rejectVerification(
            req.user!.id,
            String(req.params.id),
            reason
        );

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "Verification rejected",
                    { verification },
                    req.meta
                )
            );
    });

    // Streams the private KYC document to the reviewing admin/moderator.
    // Not cacheable — this must never end up in a shared cache.
    getDocument = asyncHandler(async (req: Request, res: Response) => {
        const filePath = await this.service.getDocumentFilePath(
            String(req.params.id)
        );

        res.setHeader("Cache-Control", "private, no-store");
        return res.sendFile(filePath);
    });
}
