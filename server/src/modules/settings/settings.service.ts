import { SettingsRepository } from "./settings.repository";

export interface PlatformSettings {
    preModerationEnabled: boolean;
}

export class SettingsService {
    constructor(private readonly repository: SettingsRepository) {}

    async getSettings(): Promise<PlatformSettings> {
        let settings = await this.repository.getSettings();
        if (!settings) {
            await this.repository.ensureSettingsRow();
            settings = await this.repository.getSettings();
        }
        return {
            preModerationEnabled: settings?.preModerationEnabled ?? false
        };
    }

    async updateSettings(changes: {
        preModerationEnabled?: boolean;
    }): Promise<PlatformSettings> {
        await this.repository.ensureSettingsRow();
        const settings = await this.repository.updateSettings(changes);
        return {
            preModerationEnabled: settings?.preModerationEnabled ?? false
        };
    }
}
