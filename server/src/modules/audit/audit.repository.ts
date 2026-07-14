import { SQL, and, count, desc, eq, like } from "drizzle-orm";
import { DrizzleDB, PgSchemaType } from "../../db";

export class AuditRepository {
    constructor(
        private readonly db: DrizzleDB,
        private readonly schema: PgSchemaType
    ) {}

    /** Newest-first audit trail, optionally narrowed by action prefix
     * (e.g. "escrow" matches escrow.release / escrow.refund). */
    async list(
        actionPrefix: string | undefined,
        page: number,
        limit: number
    ) {
        const logs = this.schema.auditLogsTable;
        const users = this.schema.usersTable;
        const where: SQL | undefined = actionPrefix
            ? and(like(logs.action, `${actionPrefix}%`))
            : undefined;

        const rows = await this.db
            .select({
                log: logs,
                actorName: users.fullName
            })
            .from(logs)
            .innerJoin(users, eq(users.id, logs.actorId))
            .where(where)
            .orderBy(desc(logs.createdAt))
            .limit(limit)
            .offset((page - 1) * limit);

        const [{ total }] = await this.db
            .select({ total: count() })
            .from(logs)
            .where(where);

        return { rows, total };
    }
}
