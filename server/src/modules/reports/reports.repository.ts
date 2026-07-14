import { SQL, count, desc, eq } from "drizzle-orm";
import { DrizzleDB, PgSchemaType } from "../../db";
import {
    ReportReason,
    ReportStatus,
    ReportTargetType
} from "./reports.types";

export interface NewReport {
    id: string;
    reporterId: string;
    targetType: ReportTargetType;
    targetId: string;
    reason: ReportReason;
    details: string | null;
}

export class ReportsRepository {
    constructor(
        private readonly db: DrizzleDB,
        private readonly schema: PgSchemaType
    ) {}

    async create(report: NewReport): Promise<void> {
        await this.db.insert(this.schema.reportsTable).values(report);
    }

    async getById(id: string) {
        const [row] = await this.db
            .select()
            .from(this.schema.reportsTable)
            .where(eq(this.schema.reportsTable.id, id))
            .limit(1);
        return row;
    }

    async list(status: ReportStatus | undefined, page: number, limit: number) {
        const reports = this.schema.reportsTable;
        const users = this.schema.usersTable;
        const where: SQL | undefined = status
            ? eq(reports.status, status)
            : undefined;

        const rows = await this.db
            .select({
                report: reports,
                reporterName: users.fullName
            })
            .from(reports)
            .innerJoin(users, eq(users.id, reports.reporterId))
            .where(where)
            .orderBy(desc(reports.createdAt))
            .limit(limit)
            .offset((page - 1) * limit);

        const [{ total }] = await this.db
            .select({ total: count() })
            .from(reports)
            .where(where);

        return { rows, total };
    }

    async resolve(
        id: string,
        status: Extract<ReportStatus, "resolved" | "dismissed">,
        resolvedBy: string,
        resolutionNote: string | null
    ) {
        const [row] = await this.db
            .update(this.schema.reportsTable)
            .set({
                status,
                resolvedBy,
                resolutionNote,
                resolvedAt: new Date()
            })
            .where(eq(this.schema.reportsTable.id, id))
            .returning();
        return row;
    }

    async insertAuditLog(row: {
        id: string;
        actorId: string;
        action: string;
        targetType: string;
        targetId: string;
        details: Record<string, unknown>;
    }) {
        await this.db.insert(this.schema.auditLogsTable).values(row);
    }
}
