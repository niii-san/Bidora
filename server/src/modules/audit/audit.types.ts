export interface AuditLogView {
    id: string;
    actor: { id: string; fullName: string };
    action: string;
    targetType: string;
    targetId: string;
    details: Record<string, unknown> | null;
    createdAt: Date;
}
