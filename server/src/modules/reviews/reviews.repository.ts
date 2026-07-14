import { and, avg, count, desc, eq, sql } from "drizzle-orm";
import { DrizzleDB, PgSchemaType } from "../../db";
import { RatingSummary, ReviewAuthorRole } from "./reviews.types";

/** A drizzle handle that works inside or outside a transaction. */
type DbClient =
    | DrizzleDB
    | Parameters<Parameters<DrizzleDB["transaction"]>[0]>[0];

export interface NewReview {
    id: string;
    orderId: string;
    authorId: string;
    subjectId: string;
    authorRole: ReviewAuthorRole;
    rating: number;
    comment: string | null;
}

export class ReviewsRepository {
    constructor(
        private readonly db: DrizzleDB,
        private readonly schema: PgSchemaType
    ) {}

    transaction<T>(fn: (tx: DbClient) => Promise<T>): Promise<T> {
        return this.db.transaction(fn);
    }

    async create(
        review: NewReview,
        client: DbClient = this.db
    ): Promise<void> {
        await client.insert(this.schema.reviewsTable).values(review);
    }

    /** Bumps the subject's denormalized rating aggregate on users. */
    async addToUserRating(
        subjectId: string,
        rating: number,
        client: DbClient = this.db
    ): Promise<void> {
        const users = this.schema.usersTable;
        await client
            .update(users)
            .set({
                ratingSum: sql`${users.ratingSum} + ${rating}`,
                ratingCount: sql`${users.ratingCount} + 1`
            })
            .where(eq(users.id, subjectId));
    }

    async getByOrderAndAuthor(orderId: string, authorId: string) {
        const reviews = this.schema.reviewsTable;
        const [row] = await this.db
            .select()
            .from(reviews)
            .where(
                and(
                    eq(reviews.orderId, orderId),
                    eq(reviews.authorId, authorId)
                )
            )
            .limit(1);
        return row;
    }

    async listByOrder(orderId: string) {
        return this.joined(eq(this.schema.reviewsTable.orderId, orderId));
    }

    async listBySubject(subjectId: string, page: number, limit: number) {
        const reviews = this.schema.reviewsTable;
        const rows = await this.joined(
            eq(reviews.subjectId, subjectId),
            page,
            limit
        );
        const [{ total }] = await this.db
            .select({ total: count() })
            .from(reviews)
            .where(eq(reviews.subjectId, subjectId));
        return { rows, total };
    }

    async ratingSummary(subjectId: string): Promise<RatingSummary> {
        const reviews = this.schema.reviewsTable;
        const [row] = await this.db
            .select({ average: avg(reviews.rating), total: count() })
            .from(reviews)
            .where(eq(reviews.subjectId, subjectId));
        return {
            average: row?.average ? Math.round(Number(row.average) * 10) / 10 : 0,
            count: row?.total ?? 0
        };
    }

    private joined(
        where: ReturnType<typeof eq>,
        page?: number,
        limit?: number
    ) {
        const reviews = this.schema.reviewsTable;
        const users = this.schema.usersTable;
        const query = this.db
            .select({
                id: reviews.id,
                orderId: reviews.orderId,
                authorId: reviews.authorId,
                authorName: users.fullName,
                subjectId: reviews.subjectId,
                authorRole: reviews.authorRole,
                rating: reviews.rating,
                comment: reviews.comment,
                createdAt: reviews.createdAt
            })
            .from(reviews)
            .innerJoin(users, eq(users.id, reviews.authorId))
            .where(where)
            .orderBy(desc(reviews.createdAt))
            .$dynamic();

        if (page !== undefined && limit !== undefined) {
            return query.limit(limit).offset((page - 1) * limit);
        }
        return query;
    }
}
