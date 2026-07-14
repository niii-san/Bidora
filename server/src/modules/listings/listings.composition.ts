import { pgdb, pgSchema } from "../../db";
import { ListingsController } from "./listings.controller";
import { ListingsRepository } from "./listings.repository";
import { ListingsService } from "./listings.service";
import { categoriesService } from "../categories/categories.composition";
import { settingsService } from "../settings/settings.composition";
// Own instance of the (stateless) watchlist repository for `watched`
// annotation — a fresh `new` rather than importing watchlist.composition
// keeps the two module compositions from importing each other.
import { WatchlistRepository } from "../watchlist/watchlist.repository";
import { notificationsService } from "../notifications/notifications.composition";

export const listingsRepository = new ListingsRepository(pgdb, pgSchema);
const listingsService = new ListingsService(
    listingsRepository,
    categoriesService,
    settingsService,
    new WatchlistRepository(pgdb, pgSchema),
    notificationsService
);
export const listingsController = new ListingsController(listingsService);
