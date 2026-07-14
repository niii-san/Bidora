import { count, desc, eq, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { DrizzleDB, PgSchemaType } from "../../db";
import { DbClient, EscrowRow } from "./wallet.types";

export class WalletRepository {
    constructor(
        private readonly db: DrizzleDB,
        private readonly schema: PgSchemaType
    ) {}

    transaction<T>(fn: (tx: DbClient) => Promise<T>): Promise<T> {
        return this.db.transaction(fn);
    }

    /** Locks the user's row — every balance/hold read-then-write for a
     * user must run under this lock to prevent double-spending. */
    async getUserForUpdate(userId: string, tx: DbClient) {
        const [user] = await tx
            .select()
            .from(this.schema.usersTable)
            .where(eq(this.schema.usersTable.id, userId))
            .limit(1)
            .for("update");
        return user ?? null;
    }

    async getUserById(userId: string, client: DbClient = this.db) {
        const [user] = await client
            .select()
            .from(this.schema.usersTable)
            .where(eq(this.schema.usersTable.id, userId))
            .limit(1);
        return user ?? null;
    }

    /** The platform treasury account (ADMIN_EMAIL), row-locked for a fee
     * credit. Email is stored lowercased at signup. */
    async getUserByEmailForUpdate(email: string, tx: DbClient) {
        const [user] = await tx
            .select()
            .from(this.schema.usersTable)
            .where(eq(this.schema.usersTable.emailAddress, email.toLowerCase()))
            .limit(1)
            .for("update");
        return user ?? null;
    }

    async setBalance(userId: string, balance: number, tx: DbClient) {
        await tx
            .update(this.schema.usersTable)
            .set({ balance, updatedAt: new Date() })
            .where(eq(this.schema.usersTable.id, userId));
    }

    // ---- holds ----

    async getHeldSum(
        userId: string,
        client: DbClient = this.db
    ): Promise<number> {
        const holds = this.schema.walletHoldsTable;
        const [row] = await client
            .select({
                value: sql<number>`coalesce(sum(${holds.amount}), 0)`
            })
            .from(holds)
            .where(eq(holds.userId, userId));
        return Number(row?.value ?? 0);
    }

    async getHoldByListing(listingId: string, client: DbClient = this.db) {
        const holds = this.schema.walletHoldsTable;
        const [hold] = await client
            .select()
            .from(holds)
            .where(eq(holds.listingId, listingId))
            .limit(1);
        return hold ?? null;
    }

    async upsertHold(
        hold: { id: string; listingId: string; userId: string; amount: number },
        tx: DbClient
    ) {
        const holds = this.schema.walletHoldsTable;
        await tx
            .insert(holds)
            .values(hold)
            .onConflictDoUpdate({
                target: holds.listingId,
                set: {
                    userId: hold.userId,
                    amount: hold.amount,
                    updatedAt: new Date()
                }
            });
    }

    async deleteHoldByListing(listingId: string, tx: DbClient) {
        await tx
            .delete(this.schema.walletHoldsTable)
            .where(eq(this.schema.walletHoldsTable.listingId, listingId));
    }

    // ---- ledger ----

    async insertTransaction(
        row: {
            id: string;
            userId: string;
            type: "admin_credit" | "admin_debit" | "bid_capture" | "escrow_release" | "escrow_refund" | "platform_fee";
            amount: number;
            balanceAfter: number;
            note?: string | null;
            listingId?: string | null;
            actorId?: string | null;
        },
        tx: DbClient
    ) {
        await tx.insert(this.schema.walletTransactionsTable).values(row);
    }

    async listTransactions(userId: string, page: number, limit: number) {
        const table = this.schema.walletTransactionsTable;
        const filter = eq(table.userId, userId);

        const rows = await this.db
            .select()
            .from(table)
            .where(filter)
            .orderBy(desc(table.createdAt))
            .limit(limit)
            .offset((page - 1) * limit);

        const [{ total }] = await this.db
            .select({ total: count() })
            .from(table)
            .where(filter);

        return { rows, total };
    }

    // ---- escrows ----

    async insertEscrow(
        escrow: {
            id: string;
            listingId: string;
            buyerId: string;
            sellerId: string;
            amount: number;
        },
        tx: DbClient
    ) {
        await tx.insert(this.schema.escrowsTable).values(escrow);
    }

    async getEscrowForUpdate(escrowId: string, tx: DbClient) {
        const [escrow] = await tx
            .select()
            .from(this.schema.escrowsTable)
            .where(eq(this.schema.escrowsTable.id, escrowId))
            .limit(1)
            .for("update");
        return escrow ?? null;
    }

    async resolveEscrow(
        escrowId: string,
        status: EscrowRow["status"],
        resolvedBy: string,
        tx: DbClient
    ) {
        await tx
            .update(this.schema.escrowsTable)
            .set({ status, resolvedBy, resolvedAt: new Date() })
            .where(eq(this.schema.escrowsTable.id, escrowId));
    }

    async listEscrows(
        status: EscrowRow["status"] | undefined,
        page: number,
        limit: number
    ) {
        const escrows = this.schema.escrowsTable;
        const listings = this.schema.listingsTable;
        const buyers = alias(this.schema.usersTable, "buyers");
        const sellers = alias(this.schema.usersTable, "sellers");
        const filter = status ? eq(escrows.status, status) : undefined;

        const rows = await this.db
            .select({
                escrow: escrows,
                listingTitle: listings.title,
                buyerName: buyers.fullName,
                buyerEmail: buyers.emailAddress,
                sellerName: sellers.fullName,
                sellerEmail: sellers.emailAddress
            })
            .from(escrows)
            .innerJoin(listings, eq(escrows.listingId, listings.id))
            .innerJoin(buyers, eq(escrows.buyerId, buyers.id))
            .innerJoin(sellers, eq(escrows.sellerId, sellers.id))
            .where(filter)
            .orderBy(desc(escrows.createdAt))
            .limit(limit)
            .offset((page - 1) * limit);

        const [{ total }] = await this.db
            .select({ total: count() })
            .from(escrows)
            .where(filter);

        return { rows, total };
    }

    // ---- audit ----

    async insertAuditLog(
        row: {
            id: string;
            actorId: string;
            action: string;
            targetType: string;
            targetId: string;
            details: Record<string, unknown>;
        },
        client: DbClient = this.db
    ) {
        await client.insert(this.schema.auditLogsTable).values(row);
    }
}
