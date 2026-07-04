import { pgdb, pgSchema } from "../../db";
import { ListingsController } from "./listings.controller";
import { ListingsRepository } from "./listings.repository";
import { ListingsService } from "./listings.service";
import { categoriesService } from "../categories/categories.composition";
import { settingsService } from "../settings/settings.composition";

export const listingsRepository = new ListingsRepository(pgdb, pgSchema);
const listingsService = new ListingsService(
    listingsRepository,
    categoriesService,
    settingsService
);
export const listingsController = new ListingsController(listingsService);
