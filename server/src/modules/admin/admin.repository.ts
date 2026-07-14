import { count, desc, eq, ilike, or, SQL } from "drizzle-orm";
import { DrizzleDB, PgSchemaType } from "../../db";
import { ListUsersQuery } from "./admin.types";

export class AdminRepository {
    constructor(
        private readonly db: DrizzleDB,
        private readonly schema: PgSchemaType
    ) {}

    async listUsers(query: ListUsersQuery) {
        const { usersTable } = this.schema;

        let filter: SQL | undefined;
        if (query.search) {
            filter = or(
                ilike(usersTable.fullName, `%${query.search}%`),
                ilike(usersTable.emailAddress, `%${query.search}%`)
            );
        }

        const users = await this.db
            .select()
            .from(usersTable)
            .where(filter)
            .orderBy(desc(usersTable.createdAt))
            .limit(query.limit)
            .offset((query.page - 1) * query.limit);

        const [{ total }] = await this.db
            .select({ total: count() })
            .from(usersTable)
            .where(filter);

        return { users, total };
    }

    async getUserById(id: string) {
        const [user] = await this.db
            .select()
            .from(this.schema.usersTable)
            .where(eq(this.schema.usersTable.id, id))
            .limit(1);
        return user ?? null;
    }

    async suspendUser(id: string, reason: string | null) {
        const [user] = await this.db
            .update(this.schema.usersTable)
            .set({
                status: "suspended",
                suspendedAt: new Date(),
                suspensionReason: reason,
                updatedAt: new Date()
            })
            .where(eq(this.schema.usersTable.id, id))
            .returning();
        return user ?? null;
    }

    async unsuspendUser(id: string) {
        const [user] = await this.db
            .update(this.schema.usersTable)
            .set({
                status: "active",
                suspendedAt: null,
                suspensionReason: null,
                updatedAt: new Date()
            })
            .where(eq(this.schema.usersTable.id, id))
            .returning();
        return user ?? null;
    }

    async updateRole(id: string, role: "user" | "moderator" | "admin") {
        const [user] = await this.db
            .update(this.schema.usersTable)
            .set({ role, updatedAt: new Date() })
            .where(eq(this.schema.usersTable.id, id))
            .returning();
        return user ?? null;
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
