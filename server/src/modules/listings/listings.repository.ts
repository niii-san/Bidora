import {
    SQL,
    and,
    asc,
    count,
    desc,
    eq,
    gte,
    ilike,
    inArray,
    lte,
    or,
    sql
} from "drizzle-orm";
import { DrizzleDB, PgSchemaType } from "../../db";
import {
    BrowseListingsQuery,
    ListingInput,
    ListingRow,
    ListingStatus
} from "./listings.types";

export class ListingsRepository {
    constructor(
        private readonly db: DrizzleDB,
        private readonly schema: PgSchemaType
    ) {}

    async createListing(values: {
        id: string;
        sellerId: string;
        title: string;
    }) {
        const [listing] = await this.db
            .insert(this.schema.listingsTable)
            .values(values)
            .returning();
        return listing;
    }

    async getListingById(id: string) {
        const [listing] = await this.db
            .select()
            .from(this.schema.listingsTable)
            .where(eq(this.schema.listingsTable.id, id))
            .limit(1);
        return listing ?? null;
    }

    async updateListing(
        id: string,
        changes: Partial<ListingRow> & Partial<ListingInput>
    ) {
        const [listing] = await this.db
            .update(this.schema.listingsTable)
            .set({ ...changes, updatedAt: new Date() })
            .where(eq(this.schema.listingsTable.id, id))
            .returning();
        return listing ?? null;
    }

    async deleteListing(id: string) {
        await this.db
            .delete(this.schema.listingsTable)
            .where(eq(this.schema.listingsTable.id, id));
    }

    async getSellerById(id: string) {
        const [user] = await this.db
            .select()
            .from(this.schema.usersTable)
            .where(eq(this.schema.usersTable.id, id))
            .limit(1);
        return user ?? null;
    }

    async getCategoryById(id: string) {
        const [category] = await this.db
            .select()
            .from(this.schema.categoriesTable)
            .where(eq(this.schema.categoriesTable.id, id))
            .limit(1);
        return category ?? null;
    }

    // ---- images ----

    async listImages(listingId: string) {
        const table = this.schema.listingImagesTable;
        return this.db
            .select()
            .from(table)
            .where(eq(table.listingId, listingId))
            .orderBy(asc(table.sortOrder), asc(table.createdAt));
    }

    async listImagesForListings(listingIds: string[]) {
        if (listingIds.length === 0) return [];
        const table = this.schema.listingImagesTable;
        return this.db
            .select()
            .from(table)
            .where(inArray(table.listingId, listingIds))
            .orderBy(asc(table.sortOrder), asc(table.createdAt));
    }

    async countImages(listingId: string): Promise<number> {
        const [{ total }] = await this.db
            .select({ total: count() })
            .from(this.schema.listingImagesTable)
            .where(eq(this.schema.listingImagesTable.listingId, listingId));
        return total;
    }

    async addImage(image: {
        id: string;
        listingId: string;
        imagePath: string;
        thumbnailPath: string;
        sortOrder: number;
    }) {
        const [created] = await this.db
            .insert(this.schema.listingImagesTable)
            .values(image)
            .returning();
        return created;
    }

    async getImageById(id: string) {
        const [image] = await this.db
            .select()
            .from(this.schema.listingImagesTable)
            .where(eq(this.schema.listingImagesTable.id, id))
            .limit(1);
        return image ?? null;
    }

    async deleteImage(id: string) {
        await this.db
            .delete(this.schema.listingImagesTable)
            .where(eq(this.schema.listingImagesTable.id, id));
    }

    async setImageOrder(listingId: string, orderedImageIds: string[]) {
        const table = this.schema.listingImagesTable;
        await this.db.transaction(async (tx) => {
            for (let i = 0; i < orderedImageIds.length; i++) {
                await tx
                    .update(table)
                    .set({ sortOrder: i })
                    .where(
                        and(
                            eq(table.id, orderedImageIds[i]),
                            eq(table.listingId, listingId)
                        )
                    );
            }
        });
    }

    // ---- queries ----

    /** Public browse: active listings from non-suspended sellers. */
    async browseListings(query: BrowseListingsQuery) {
        const listings = this.schema.listingsTable;
        const users = this.schema.usersTable;
        const categories = this.schema.categoriesTable;

        const filters: (SQL | undefined)[] = [
            eq(listings.status, "active"),
            eq(users.status, "active")
        ];
        if (query.categoryIds && query.categoryIds.length > 0) {
            filters.push(inArray(listings.categoryId, query.categoryIds));
        }
        if (query.condition) {
            filters.push(eq(listings.condition, query.condition));
        }
        if (query.minPrice !== undefined) {
            filters.push(gte(listings.currentPrice, query.minPrice));
        }
        if (query.maxPrice !== undefined) {
            filters.push(lte(listings.currentPrice, query.maxPrice));
        }
        if (query.search) {
            filters.push(
                or(
                    ilike(listings.title, `%${query.search}%`),
                    ilike(listings.description, `%${query.search}%`)
                )
            );
        }
        const filter = and(...filters);

        const orderBy = {
            newest: [desc(listings.startedAt)],
            ending_soon: [asc(listings.endsAt)],
            price_asc: [asc(listings.currentPrice)],
            price_desc: [desc(listings.currentPrice)]
        }[query.sort];

        const rows = await this.db
            .select({
                listing: listings,
                seller: users,
                category: categories
            })
            .from(listings)
            .innerJoin(users, eq(listings.sellerId, users.id))
            .leftJoin(categories, eq(listings.categoryId, categories.id))
            .where(filter)
            .orderBy(...orderBy, asc(listings.id))
            .limit(query.limit)
            .offset((query.page - 1) * query.limit);

        const [{ total }] = await this.db
            .select({ total: count() })
            .from(listings)
            .innerJoin(users, eq(listings.sellerId, users.id))
            .where(filter);

        return { rows, total };
    }

    async getListingDetail(id: string) {
        const listings = this.schema.listingsTable;
        const users = this.schema.usersTable;
        const categories = this.schema.categoriesTable;

        const [row] = await this.db
            .select({
                listing: listings,
                seller: users,
                category: categories
            })
            .from(listings)
            .innerJoin(users, eq(listings.sellerId, users.id))
            .leftJoin(categories, eq(listings.categoryId, categories.id))
            .where(eq(listings.id, id))
            .limit(1);
        return row ?? null;
    }

    async listBySeller(
        sellerId: string,
        status: ListingStatus | undefined,
        page: number,
        limit: number
    ) {
        const listings = this.schema.listingsTable;
        const filter = and(
            eq(listings.sellerId, sellerId),
            status ? eq(listings.status, status) : undefined
        );

        const rows = await this.db
            .select()
            .from(listings)
            .where(filter)
            .orderBy(desc(listings.updatedAt))
            .limit(limit)
            .offset((page - 1) * limit);

        const [{ total }] = await this.db
            .select({ total: count() })
            .from(listings)
            .where(filter);

        return { rows, total };
    }

    /** Listings from non-suspended sellers on a seller's public profile. */
    async listActiveBySeller(sellerId: string, limit: number) {
        const listings = this.schema.listingsTable;
        return this.db
            .select()
            .from(listings)
            .where(
                and(
                    eq(listings.sellerId, sellerId),
                    eq(listings.status, "active")
                )
            )
            .orderBy(asc(listings.endsAt))
            .limit(limit);
    }

    async listForModeration(page: number, limit: number) {
        const listings = this.schema.listingsTable;
        const users = this.schema.usersTable;
        const categories = this.schema.categoriesTable;
        const filter = eq(listings.status, "pending_review");

        const rows = await this.db
            .select({
                listing: listings,
                seller: users,
                category: categories
            })
            .from(listings)
            .innerJoin(users, eq(listings.sellerId, users.id))
            .leftJoin(categories, eq(listings.categoryId, categories.id))
            .where(filter)
            .orderBy(asc(listings.updatedAt))
            .limit(limit)
            .offset((page - 1) * limit);

        const [{ total }] = await this.db
            .select({ total: count() })
            .from(listings)
            .where(filter);

        return { rows, total };
    }

    // ---- scheduler ----

    /** Flips due scheduled listings to active and computes their end time. */
    async activateDueListings(): Promise<number> {
        const listings = this.schema.listingsTable;
        const result = await this.db
            .update(listings)
            .set({
                status: "active",
                startedAt: sql`now()`,
                endsAt: sql`now() + make_interval(hours => ${listings.durationHours})`,
                currentPrice: sql`${listings.startingPrice}`,
                updatedAt: new Date()
            })
            .where(
                and(
                    eq(listings.status, "scheduled"),
                    lte(listings.scheduledStartAt, new Date())
                )
            )
            .returning({ id: listings.id });
        return result.length;
    }

    /** Ends active listings whose time is up — sold when a bid stands and
     * the reserve (if any) was met, otherwise ended without a sale. */
    async endDueListings(): Promise<number> {
        const listings = this.schema.listingsTable;
        const result = await this.db
            .update(listings)
            .set({
                status: sql`case
                    when ${listings.bidCount} > 0
                        and ${listings.leadingBidderId} is not null
                        and (${listings.reservePrice} is null
                            or ${listings.currentPrice} >= ${listings.reservePrice})
                    then 'sold'::listing_status
                    else 'ended'::listing_status
                end`,
                updatedAt: new Date()
            })
            .where(
                and(
                    eq(listings.status, "active"),
                    lte(listings.endsAt, new Date())
                )
            )
            .returning({ id: listings.id });
        return result.length;
    }
}
