import { and, count, desc, eq } from "drizzle-orm";
import { DrizzleDB, PgSchemaType } from "../../db";
import {
    KycDocumentType,
    ListVerificationsQuery,
    VerificationStatus
} from "./seller-verification.types";

export class SellerVerificationRepository {
    constructor(
        private readonly db: DrizzleDB,
        private readonly schema: PgSchemaType
    ) {}

    async createVerification(verification: {
        id: string;
        userId: string;
        documentType: KycDocumentType;
        documentPath: string;
    }) {
        const [created] = await this.db
            .insert(this.schema.sellerVerificationsTable)
            .values(verification)
            .returning();
        return created;
    }

    async getVerificationById(id: string) {
        const [verification] = await this.db
            .select()
            .from(this.schema.sellerVerificationsTable)
            .where(eq(this.schema.sellerVerificationsTable.id, id))
            .limit(1);
        return verification ?? null;
    }

    async getLatestVerificationForUser(userId: string) {
        const [verification] = await this.db
            .select()
            .from(this.schema.sellerVerificationsTable)
            .where(eq(this.schema.sellerVerificationsTable.userId, userId))
            .orderBy(desc(this.schema.sellerVerificationsTable.createdAt))
            .limit(1);
        return verification ?? null;
    }

    async getPendingVerificationForUser(userId: string) {
        const table = this.schema.sellerVerificationsTable;
        const [verification] = await this.db
            .select()
            .from(table)
            .where(
                and(eq(table.userId, userId), eq(table.status, "pending"))
            )
            .limit(1);
        return verification ?? null;
    }

    async listVerifications(query: ListVerificationsQuery) {
        const table = this.schema.sellerVerificationsTable;
        const users = this.schema.usersTable;
        const filter = eq(table.status, query.status);

        const rows = await this.db
            .select({ verification: table, user: users })
            .from(table)
            .innerJoin(users, eq(table.userId, users.id))
            .where(filter)
            .orderBy(desc(table.createdAt))
            .limit(query.limit)
            .offset((query.page - 1) * query.limit);

        const [{ total }] = await this.db
            .select({ total: count() })
            .from(table)
            .where(filter);

        return { rows, total };
    }

    async setVerificationStatus(
        id: string,
        changes: {
            status: VerificationStatus;
            rejectionReason: string | null;
            reviewedBy: string;
            reviewedAt: Date;
        }
    ) {
        const [verification] = await this.db
            .update(this.schema.sellerVerificationsTable)
            .set({ ...changes, updatedAt: new Date() })
            .where(eq(this.schema.sellerVerificationsTable.id, id))
            .returning();
        return verification ?? null;
    }

    async markUserSellerVerified(userId: string, verifiedAt: Date) {
        await this.db
            .update(this.schema.usersTable)
            .set({ sellerVerifiedAt: verifiedAt, updatedAt: new Date() })
            .where(eq(this.schema.usersTable.id, userId));
    }

    async getUserById(id: string) {
        const [user] = await this.db
            .select()
            .from(this.schema.usersTable)
            .where(eq(this.schema.usersTable.id, id))
            .limit(1);
        return user ?? null;
    }
}
