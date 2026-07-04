import { pgdb, pgSchema } from "../../db";
import { SettingsController } from "./settings.controller";
import { SettingsRepository } from "./settings.repository";
import { SettingsService } from "./settings.service";

const settingsRepository = new SettingsRepository(pgdb, pgSchema);
export const settingsService = new SettingsService(settingsRepository);
export const settingsController = new SettingsController(settingsService);
