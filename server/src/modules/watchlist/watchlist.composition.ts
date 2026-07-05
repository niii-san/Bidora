import { pgdb, pgSchema } from "../../db";
import { ListingsRepository } from "../listings/listings.repository";
import { WatchlistController } from "./watchlist.controller";
import { WatchlistRepository } from "./watchlist.repository";
import { WatchlistService } from "./watchlist.service";

// Own instance of the (stateless) listings repository for hydration — a
// fresh `new` rather than importing listings.composition keeps the two
// module compositions from importing each other (circular at load time).
const listingsRepository = new ListingsRepository(pgdb, pgSchema);

export const watchlistRepository = new WatchlistRepository(pgdb, pgSchema);
export const watchlistService = new WatchlistService(
    watchlistRepository,
    listingsRepository
);
export const watchlistController = new WatchlistController(watchlistService);
