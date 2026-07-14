import { AuditRepository } from "./audit.repository";
import { AuditLogView } from "./audit.types";

export class AuditService {
    constructor(private readonly repository: AuditRepository) {}

    async list(
        actionPrefix: string | undefined,
        page: number,
        limit: number
    ): Promise<{ logs: AuditLogView[]; total: number }> {
        const { rows, total } = await this.repository.list(
            actionPrefix,
            page,
            limit
        );
        const logs: AuditLogView[] = rows.map((row) => ({
            id: row.log.id,
            actor: { id: row.log.actorId, fullName: row.actorName },
            action: row.log.action,
            targetType: row.log.targetType,
            targetId: row.log.targetId,
            details: (row.log.details as Record<string, unknown>) ?? null,
            createdAt: row.log.createdAt
        }));
        return { logs, total };
    }
}
