import { eq } from "drizzle-orm";
import { DrizzleDB, PgSchemaType } from "../../db";

const SETTINGS_ROW_ID = 1;

export class SettingsRepository {
    constructor(
        private readonly db: DrizzleDB,
        private readonly schema: PgSchemaType
    ) {}

    async getSettings() {
        const [settings] = await this.db
            .select()
            .from(this.schema.platformSettingsTable)
            .where(eq(this.schema.platformSettingsTable.id, SETTINGS_ROW_ID))
            .limit(1);
        return settings ?? null;
    }

    /** Creates the single settings row with defaults if it doesn't exist. */
    async ensureSettingsRow() {
        await this.db
            .insert(this.schema.platformSettingsTable)
            .values({ id: SETTINGS_ROW_ID })
            .onConflictDoNothing();
    }

    async updateSettings(changes: {
        preModerationEnabled?: boolean;
        platformFeePercent?: number;
        defaultAntiSnipeWindowSecs?: number | null;
        defaultAntiSnipeExtensionSecs?: number | null;
    }) {
        const [settings] = await this.db
            .update(this.schema.platformSettingsTable)
            .set({ ...changes, updatedAt: new Date() })
            .where(eq(this.schema.platformSettingsTable.id, SETTINGS_ROW_ID))
            .returning();
        return settings ?? null;
    }
}
