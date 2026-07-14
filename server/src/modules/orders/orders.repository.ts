import { SQL, and, count, desc, eq, or } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { DrizzleDB, PgSchemaType } from "../../db";
import { DbClient, JoinedOrderRow, OrderRow } from "./orders.types";

export interface NewOrder {
    id: string;
    listingId: string;
    buyerId: string;
    sellerId: string;
    escrowId: string;
    finalPrice: number;
}

export class OrdersRepository {
    constructor(
        private readonly db: DrizzleDB,
        private readonly schema: PgSchemaType
    ) {}

    async create(order: NewOrder, client: DbClient = this.db): Promise<void> {
        await client.insert(this.schema.ordersTable).values({
            ...order,
            paymentStatus: "paid"
        });
    }

    /** One joined row, or undefined. */
    async getById(id: string): Promise<JoinedOrderRow | undefined> {
        const [row] = await this.joinedQuery(
            eq(this.schema.ordersTable.id, id)
        );
        return row;
    }

    async getByEscrowId(
        escrowId: string,
        client: DbClient = this.db
    ): Promise<OrderRow | undefined> {
        const [row] = await client
            .select()
            .from(this.schema.ordersTable)
            .where(eq(this.schema.ordersTable.escrowId, escrowId))
            .limit(1);
        return row;
    }

    /** Orders where the user is buyer or seller, newest first. */
    async listForUser(userId: string, page: number, limit: number) {
        const orders = this.schema.ordersTable;
        const mine = or(
            eq(orders.buyerId, userId),
            eq(orders.sellerId, userId)
        );
        const rows = await this.joinedQuery(mine, page, limit);
        const [{ total }] = await this.db
            .select({ total: count() })
            .from(orders)
            .where(mine);
        return { rows, total };
    }

    async update(
        id: string,
        patch: Partial<OrderRow>,
        client: DbClient = this.db
    ): Promise<OrderRow | undefined> {
        const [row] = await client
            .update(this.schema.ordersTable)
            .set({ ...patch, updatedAt: new Date() })
            .where(eq(this.schema.ordersTable.id, id))
            .returning();
        return row;
    }

    private joinedQuery(
        where: SQL | undefined,
        page?: number,
        limit?: number
    ) {
        const orders = this.schema.ordersTable;
        const listings = this.schema.listingsTable;
        const images = this.schema.listingImagesTable;
        const buyer = alias(this.schema.usersTable, "buyer");
        const seller = alias(this.schema.usersTable, "seller");
        // cover thumbnail: the listing's lowest sort_order image
        const cover = alias(images, "cover");

        let query = this.db
            .select({
                order: orders,
                listingTitle: listings.title,
                thumbnailPath: cover.thumbnailPath,
                buyerName: buyer.fullName,
                sellerName: seller.fullName
            })
            .from(orders)
            .innerJoin(listings, eq(listings.id, orders.listingId))
            .innerJoin(buyer, eq(buyer.id, orders.buyerId))
            .innerJoin(seller, eq(seller.id, orders.sellerId))
            .leftJoin(
                cover,
                and(eq(cover.listingId, orders.listingId), eq(cover.sortOrder, 0))
            )
            .where(where)
            .orderBy(desc(orders.createdAt))
            .$dynamic();

        if (limit !== undefined && page !== undefined) {
            query = query.limit(limit).offset((page - 1) * limit);
        }
        return query as unknown as Promise<JoinedOrderRow[]>;
    }
}
