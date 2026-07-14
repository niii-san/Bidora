import { and, asc, count, desc, eq, isNull, lt, sql } from "drizzle-orm";
import { DrizzleDB, PgSchemaType } from "../../db";
import { NotificationData, NotificationType } from "./notifications.types";

export interface NewNotification {
    id: string;
    userId: string;
    type: NotificationType;
    title: string;
    body: string;
    data: NotificationData | null;
}

export interface NewOutboxEmail {
    id: string;
    toEmail: string;
    toUserId: string | null;
    subject: string;
    html: string;
    text: string | null;
}

export class NotificationsRepository {
    constructor(
        private readonly db: DrizzleDB,
        private readonly schema: PgSchemaType
    ) {}

    async insert(row: NewNotification) {
        const [inserted] = await this.db
            .insert(this.schema.notificationsTable)
            .values(row)
            .returning();
        return inserted;
    }

    async list(
        userId: string,
        page: number,
        limit: number,
        unreadOnly: boolean
    ) {
        const table = this.schema.notificationsTable;
        const where = unreadOnly
            ? and(eq(table.userId, userId), isNull(table.readAt))
            : eq(table.userId, userId);

        const rows = await this.db
            .select()
            .from(table)
            .where(where)
            .orderBy(desc(table.createdAt))
            .limit(limit)
            .offset((page - 1) * limit);

        const [{ total }] = await this.db
            .select({ total: count() })
            .from(table)
            .where(where);

        return { rows, total };
    }

    async unreadCount(userId: string): Promise<number> {
        const table = this.schema.notificationsTable;
        const [{ total }] = await this.db
            .select({ total: count() })
            .from(table)
            .where(and(eq(table.userId, userId), isNull(table.readAt)));
        return total;
    }

    /** Marks one notification read; returns true if it belonged to the user. */
    async markRead(userId: string, id: string): Promise<boolean> {
        const table = this.schema.notificationsTable;
        const updated = await this.db
            .update(table)
            .set({ readAt: new Date() })
            .where(
                and(
                    eq(table.id, id),
                    eq(table.userId, userId),
                    isNull(table.readAt)
                )
            )
            .returning({ id: table.id });
        return updated.length > 0;
    }

    async markAllRead(userId: string): Promise<void> {
        const table = this.schema.notificationsTable;
        await this.db
            .update(table)
            .set({ readAt: new Date() })
            .where(and(eq(table.userId, userId), isNull(table.readAt)));
    }

    async getPreferences(userId: string) {
        const [row] = await this.db
            .select()
            .from(this.schema.notificationPreferencesTable)
            .where(eq(this.schema.notificationPreferencesTable.userId, userId))
            .limit(1);
        return row;
    }

    async upsertPreferences(
        userId: string,
        prefs: {
            emailEnabled: boolean;
            mutedInApp: string[];
            mutedEmail: string[];
        }
    ) {
        const table = this.schema.notificationPreferencesTable;
        await this.db
            .insert(table)
            .values({ userId, ...prefs, updatedAt: new Date() })
            .onConflictDoUpdate({
                target: table.userId,
                set: { ...prefs, updatedAt: new Date() }
            });
    }

    /** Contact details for the email channel. */
    async getUserContact(userId: string) {
        const [row] = await this.db
            .select({
                emailAddress: this.schema.usersTable.emailAddress,
                fullName: this.schema.usersTable.fullName
            })
            .from(this.schema.usersTable)
            .where(eq(this.schema.usersTable.id, userId))
            .limit(1);
        return row;
    }

    async enqueueEmail(row: NewOutboxEmail): Promise<void> {
        await this.db.insert(this.schema.emailOutboxTable).values(row);
    }

    /** Pending emails still under the retry cap, oldest first. */
    async claimPendingEmails(limit: number, maxAttempts: number) {
        const table = this.schema.emailOutboxTable;
        return this.db
            .select()
            .from(table)
            .where(
                and(
                    eq(table.status, "pending"),
                    lt(table.attempts, maxAttempts)
                )
            )
            .orderBy(asc(table.createdAt))
            .limit(limit);
    }

    async markEmailSent(id: string): Promise<void> {
        const table = this.schema.emailOutboxTable;
        await this.db
            .update(table)
            .set({
                status: "sent",
                attempts: sql`${table.attempts} + 1`,
                sentAt: new Date(),
                updatedAt: new Date()
            })
            .where(eq(table.id, id));
    }

    /** Bumps the attempt counter; flips to `failed` once the cap is hit. */
    async markEmailFailed(
        id: string,
        error: string,
        maxAttempts: number
    ): Promise<void> {
        const table = this.schema.emailOutboxTable;
        await this.db
            .update(table)
            .set({
                status: sql`case when ${table.attempts} + 1 >= ${maxAttempts} then 'failed'::email_outbox_status else 'pending'::email_outbox_status end`,
                attempts: sql`${table.attempts} + 1`,
                lastError: error.slice(0, 1000),
                updatedAt: new Date()
            })
            .where(eq(table.id, id));
    }
}
