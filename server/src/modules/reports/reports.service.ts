import { v4 } from "uuid";
import { ReportsRepository } from "./reports.repository";
import {
    REPORT_REASONS,
    ReportReason,
    ReportStatus,
    ReportTargetType,
    ReportView
} from "./reports.types";
import { ListingsRepository } from "../listings/listings.repository";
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

type ReportRow = NonNullable<Awaited<ReturnType<ReportsRepository["getById"]>>>;

export class ReportsService {
    constructor(
        private readonly repository: ReportsRepository,
        private readonly listingsRepository: ListingsRepository,
        private readonly notifications: NotificationsService
    ) {}

    async createReport(
        reporter: AuthUser,
        input: {
            targetType: unknown;
            targetId: unknown;
            reason: unknown;
            details: unknown;
        }
    ): Promise<ReportView> {
        const targetType = input.targetType;
        if (targetType !== "listing" && targetType !== "user") {
            throw invalidError("targetType", "Invalid report target");
        }
        const targetId =
            typeof input.targetId === "string" ? input.targetId : "";
        if (!targetId) throw invalidError("targetId", "targetId is required");

        const reason = input.reason;
        if (
            typeof reason !== "string" ||
            !REPORT_REASONS.includes(reason as ReportReason)
        ) {
            throw invalidError("reason", "Invalid report reason");
        }
        const details =
            typeof input.details === "string" && input.details.trim()
                ? input.details.trim().slice(0, 1000)
                : null;

        const label = await this.resolveTarget(targetType, targetId, reporter);

        const id = v4();
        await this.repository.create({
            id,
            reporterId: reporter.id,
            targetType,
            targetId,
            reason: reason as ReportReason,
            details
        });

        return {
            id,
            reporter: { id: reporter.id, fullName: reporter.fullName },
            targetType,
            targetId,
            targetLabel: label,
            reason: reason as ReportReason,
            details,
            status: "open",
            resolutionNote: null,
            resolvedAt: null,
            createdAt: new Date()
        };
    }

    async listReports(
        status: ReportStatus | undefined,
        page: number,
        limit: number
    ): Promise<{ reports: ReportView[]; total: number }> {
        const { rows, total } = await this.repository.list(status, page, limit);
        const reports = await Promise.all(
            rows.map(async ({ report, reporterName }) => ({
                id: report.id,
                reporter: { id: report.reporterId, fullName: reporterName },
                targetType: report.targetType,
                targetId: report.targetId,
                targetLabel: await this.labelFor(
                    report.targetType,
                    report.targetId
                ),
                reason: report.reason,
                details: report.details,
                status: report.status,
                resolutionNote: report.resolutionNote,
                resolvedAt: report.resolvedAt,
                createdAt: report.createdAt
            }))
        );
        return { reports, total };
    }

    async resolveReport(
        actor: AuthUser,
        id: string,
        decision: "resolved" | "dismissed",
        note: string | null
    ): Promise<ReportView> {
        const report = await this.repository.getById(id);
        if (!report) throw notFoundError("Report not found");
        if (report.status === "resolved" || report.status === "dismissed") {
            throw new HttpError(
                409,
                ErrorCodes.resource.alreadyExists.code,
                `This report was already ${report.status}`,
                []
            );
        }

        const updated = await this.repository.resolve(
            id,
            decision,
            actor.id,
            note
        );
        if (!updated) throw notFoundError("Report not found");

        await this.repository.insertAuditLog({
            id: v4(),
            actorId: actor.id,
            action: decision === "resolved" ? "report.resolve" : "report.dismiss",
            targetType: "report",
            targetId: id,
            details: {
                targetType: report.targetType,
                targetId: report.targetId,
                reason: report.reason,
                note
            }
        });

        // let the reporter know the outcome
        await this.notifications.dispatch({
            userId: report.reporterId,
            type: "report_update",
            title:
                decision === "resolved"
                    ? "Your report was actioned"
                    : "Your report was reviewed",
            body:
                decision === "resolved"
                    ? "Thanks — we reviewed your report and took action."
                    : "Thanks for flagging this. We reviewed it and found no action was needed.",
            data: { url: "/listings" }
        });

        return this.toView(updated, actor.fullName);
    }

    private async toView(
        report: ReportRow,
        reporterName: string
    ): Promise<ReportView> {
        return {
            id: report.id,
            reporter: { id: report.reporterId, fullName: reporterName },
            targetType: report.targetType,
            targetId: report.targetId,
            targetLabel: await this.labelFor(
                report.targetType,
                report.targetId
            ),
            reason: report.reason,
            details: report.details,
            status: report.status,
            resolutionNote: report.resolutionNote,
            resolvedAt: report.resolvedAt,
            createdAt: report.createdAt
        };
    }

    private async resolveTarget(
        targetType: ReportTargetType,
        targetId: string,
        reporter: AuthUser
    ): Promise<string> {
        if (targetType === "listing") {
            const listing = await this.listingsRepository.getListingById(
                targetId
            );
            if (!listing) throw notFoundError("Listing not found");
            return listing.title;
        }
        if (targetId === reporter.id) {
            throw invalidError("targetId", "You can't report yourself");
        }
        const user = await this.listingsRepository.getSellerById(targetId);
        if (!user) throw notFoundError("User not found");
        return user.fullName;
    }

    private async labelFor(
        targetType: ReportTargetType,
        targetId: string
    ): Promise<string> {
        if (targetType === "listing") {
            const listing = await this.listingsRepository.getListingById(
                targetId
            );
            return listing?.title ?? "(deleted listing)";
        }
        const user = await this.listingsRepository.getSellerById(targetId);
        return user?.fullName ?? "(deleted user)";
    }
}
