import { v4 } from "uuid";
import { NotificationsRepository } from "./notifications.repository";
import {
    DispatchInput,
    NotificationPreferences,
    NotificationType,
    NotificationView
} from "./notifications.types";
import { realtime } from "../../lib/realtime";
import { renderNotificationEmail } from "../../lib/email-templates";

// Events the user can never silence — they carry money or account-state
// consequences. All others are mutable per channel.
const CRITICAL: ReadonlySet<NotificationType> = new Set([
    "auction_won",
    "payment_status_changed",
    "dispute_update",
    "seller_rejected"
]);

const DEFAULT_PREFERENCES: NotificationPreferences = {
    emailEnabled: true,
    mutedInApp: [],
    mutedEmail: []
};

type NotificationRow = Awaited<
    ReturnType<NotificationsRepository["insert"]>
>;

function toView(row: NotificationRow): NotificationView {
    return {
        id: row.id,
        type: row.type as NotificationType,
        title: row.title,
        body: row.body,
        data: (row.data as NotificationView["data"]) ?? null,
        read: row.readAt !== null,
        createdAt: row.createdAt.toISOString()
    };
}

export class NotificationsService {
    constructor(private readonly repository: NotificationsRepository) {}

    /**
     * Fan a single event out across the in-app and email channels, honoring
     * the recipient's preferences. Best-effort: notification delivery must
     * never break the action that triggered it, so failures are logged, not
     * thrown. Call this after the triggering transaction has committed.
     */
    async dispatch(input: DispatchInput): Promise<void> {
        try {
            const prefs = await this.resolvePreferences(input.userId);
            const critical = CRITICAL.has(input.type);
            const wantsInApp =
                critical || !prefs.mutedInApp.includes(input.type);
            const wantsEmail =
                prefs.emailEnabled &&
                (critical || !prefs.mutedEmail.includes(input.type));

            if (wantsInApp) {
                const row = await this.repository.insert({
                    id: v4(),
                    userId: input.userId,
                    type: input.type,
                    title: input.title,
                    body: input.body,
                    data: input.data ?? null
                });
                // live push to the user's private socket room
                realtime.notifyUser(
                    input.userId,
                    "notification:new",
                    toView(row)
                );
            }

            if (wantsEmail) {
                await this.enqueueEmail(input);
            }
        } catch (error) {
            console.error(
                `Notification dispatch failed (user=${input.userId}, type=${input.type})`,
                error
            );
        }
    }

    /** Convenience for events that target many users (e.g. ending soon). */
    async dispatchMany(
        userIds: string[],
        input: Omit<DispatchInput, "userId">
    ): Promise<void> {
        await Promise.all(
            userIds.map((userId) => this.dispatch({ ...input, userId }))
        );
    }

    async listForUser(
        userId: string,
        page: number,
        limit: number,
        unreadOnly: boolean
    ): Promise<{
        notifications: NotificationView[];
        unread: number;
        total: number;
    }> {
        const [{ rows, total }, unread] = await Promise.all([
            this.repository.list(userId, page, limit, unreadOnly),
            this.repository.unreadCount(userId)
        ]);
        return { notifications: rows.map(toView), unread, total };
    }

    unreadCount(userId: string): Promise<number> {
        return this.repository.unreadCount(userId);
    }

    markRead(userId: string, id: string): Promise<boolean> {
        return this.repository.markRead(userId, id);
    }

    markAllRead(userId: string): Promise<void> {
        return this.repository.markAllRead(userId);
    }

    async getPreferences(userId: string): Promise<NotificationPreferences> {
        return this.resolvePreferences(userId);
    }

    async updatePreferences(
        userId: string,
        prefs: NotificationPreferences
    ): Promise<NotificationPreferences> {
        await this.repository.upsertPreferences(userId, {
            emailEnabled: prefs.emailEnabled,
            mutedInApp: prefs.mutedInApp,
            mutedEmail: prefs.mutedEmail
        });
        return prefs;
    }

    private async resolvePreferences(
        userId: string
    ): Promise<NotificationPreferences> {
        const row = await this.repository.getPreferences(userId);
        if (!row) return DEFAULT_PREFERENCES;
        return {
            emailEnabled: row.emailEnabled,
            mutedInApp: (row.mutedInApp as NotificationType[]) ?? [],
            mutedEmail: (row.mutedEmail as NotificationType[]) ?? []
        };
    }

    private async enqueueEmail(input: DispatchInput): Promise<void> {
        const contact = await this.repository.getUserContact(input.userId);
        if (!contact) return;

        const rendered = renderNotificationEmail({
            recipientName: contact.fullName,
            title: input.title,
            body: input.body,
            ctaUrl: input.data?.url ?? null,
            ctaLabel: input.ctaLabel
        });

        await this.repository.enqueueEmail({
            id: v4(),
            toEmail: contact.emailAddress,
            toUserId: input.userId,
            subject: rendered.subject,
            html: rendered.html,
            text: rendered.text
        });
    }
}
