import { SQL, count, desc, eq } from "drizzle-orm";
import { DrizzleDB, PgSchemaType } from "../../db";
import { DisputeReason, DisputeStatus } from "./disputes.types";

export interface NewDispute {
    id: string;
    orderId: string;
    openedBy: string;
    reason: DisputeReason;
    details: string;
}

export class DisputesRepository {
    constructor(
        private readonly db: DrizzleDB,
        private readonly schema: PgSchemaType
    ) {}

    async create(dispute: NewDispute): Promise<void> {
        await this.db.insert(this.schema.disputesTable).values(dispute);
    }

    async getById(id: string) {
        const [row] = await this.db
            .select()
            .from(this.schema.disputesTable)
            .where(eq(this.schema.disputesTable.id, id))
            .limit(1);
        return row;
    }

    async getByOrderId(orderId: string) {
        const [row] = await this.db
            .select()
            .from(this.schema.disputesTable)
            .where(eq(this.schema.disputesTable.orderId, orderId))
            .limit(1);
        return row;
    }

    async list(
        status: DisputeStatus | undefined,
        page: number,
        limit: number
    ) {
        const disputes = this.schema.disputesTable;
        const listings = this.schema.listingsTable;
        const orders = this.schema.ordersTable;
        const users = this.schema.usersTable;
        const where: SQL | undefined = status
            ? eq(disputes.status, status)
            : undefined;

        const rows = await this.db
            .select({
                dispute: disputes,
                listingId: orders.listingId,
                listingTitle: listings.title,
                openerName: users.fullName
            })
            .from(disputes)
            .innerJoin(orders, eq(orders.id, disputes.orderId))
            .innerJoin(listings, eq(listings.id, orders.listingId))
            .innerJoin(users, eq(users.id, disputes.openedBy))
            .where(where)
            .orderBy(desc(disputes.createdAt))
            .limit(limit)
            .offset((page - 1) * limit);

        const [{ total }] = await this.db
            .select({ total: count() })
            .from(disputes)
            .where(where);

        return { rows, total };
    }

    async updateStatus(
        id: string,
        status: DisputeStatus,
        resolvedBy: string | null,
        resolutionNote: string | null,
        resolved: boolean
    ) {
        const [row] = await this.db
            .update(this.schema.disputesTable)
            .set({
                status,
                resolutionNote,
                resolvedBy,
                resolvedAt: resolved ? new Date() : null,
                updatedAt: new Date()
            })
            .where(eq(this.schema.disputesTable.id, id))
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
