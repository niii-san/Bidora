import { SettingsRepository } from "./settings.repository";

export interface PlatformSettings {
    preModerationEnabled: boolean;
    platformFeePercent: number;
    defaultAntiSnipeWindowSecs: number | null;
    defaultAntiSnipeExtensionSecs: number | null;
}

export interface SettingsChanges {
    preModerationEnabled?: boolean;
    platformFeePercent?: number;
    defaultAntiSnipeWindowSecs?: number | null;
    defaultAntiSnipeExtensionSecs?: number | null;
}

function toView(
    settings: Awaited<ReturnType<SettingsRepository["getSettings"]>>
): PlatformSettings {
    return {
        preModerationEnabled: settings?.preModerationEnabled ?? false,
        platformFeePercent: settings?.platformFeePercent ?? 0,
        defaultAntiSnipeWindowSecs:
            settings?.defaultAntiSnipeWindowSecs ?? null,
        defaultAntiSnipeExtensionSecs:
            settings?.defaultAntiSnipeExtensionSecs ?? null
    };
}

export class SettingsService {
    constructor(private readonly repository: SettingsRepository) {}

    async getSettings(): Promise<PlatformSettings> {
        let settings = await this.repository.getSettings();
        if (!settings) {
            await this.repository.ensureSettingsRow();
            settings = await this.repository.getSettings();
        }
        return toView(settings);
    }

    async updateSettings(changes: SettingsChanges): Promise<PlatformSettings> {
        await this.repository.ensureSettingsRow();
        const settings = await this.repository.updateSettings(changes);
        return toView(settings);
    }
}
