import { asc, sql } from "drizzle-orm";
import { v4 } from "uuid";
import { DrizzleDB, PgSchemaType } from "../../db";

export interface TierInput {
    upToAmount: number | null;
    increment: number;
}

export class BidIncrementsRepository {
    constructor(
        private readonly db: DrizzleDB,
        private readonly schema: PgSchemaType
    ) {}

    async listTiers() {
        const table = this.schema.bidIncrementTiersTable;
        // catch-all (null upToAmount) sorts last
        return this.db
            .select()
            .from(table)
            .orderBy(sql`${table.upToAmount} ASC NULLS LAST`, asc(table.id));
    }

    /** Replaces the whole ladder atomically. */
    async replaceTiers(tiers: TierInput[]) {
        const table = this.schema.bidIncrementTiersTable;
        await this.db.transaction(async (tx) => {
            await tx.delete(table);
            await tx.insert(table).values(
                tiers.map((tier) => ({
                    id: v4(),
                    upToAmount: tier.upToAmount,
                    increment: tier.increment
                }))
            );
        });
        return this.listTiers();
    }
}
