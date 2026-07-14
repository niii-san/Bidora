import { listingsRepository } from "../modules/listings/listings.composition";
import { bidsService, bidsRepository } from "../modules/bids/bids.composition";
import { watchlistRepository } from "../modules/watchlist/watchlist.composition";
import { notificationsService } from "../modules/notifications/notifications.composition";

const TICK_MS = 30_000;
// Bidders and watchers are alerted once when a listing has under an hour left.
const ENDING_SOON_WINDOW_MS = 60 * 60 * 1000;

/**
 * Fans an "ending soon" notification out to every distinct bidder and watcher
 * of each newly-claimed listing. claimEndingSoonListings stamps the listing so
 * a listing is only ever notified once.
 */
async function notifyEndingSoon(): Promise<void> {
    const listings =
        await listingsRepository.claimEndingSoonListings(ENDING_SOON_WINDOW_MS);
    for (const listing of listings) {
        const [bidders, watchers] = await Promise.all([
            bidsRepository.getDistinctBidderIds(listing.id),
            watchlistRepository.getWatcherIds(listing.id)
        ]);
        const recipients = [...new Set([...bidders, ...watchers])].filter(
            (id) => id !== listing.sellerId
        );
        if (recipients.length === 0) continue;

        await notificationsService.dispatchMany(recipients, {
            type: "ending_soon",
            title: `Ending soon: ${listing.title}`,
            body: `"${listing.title}" is closing within the hour — place or raise your bid before it ends.`,
            data: { listingId: listing.id, url: `/listings/${listing.id}` }
        });
    }
}

/**
 * Auction clock: every tick, due scheduled listings go active and expired
 * active listings finalize (sold with escrow capture, or ended). Runs
 * once immediately so restarts catch up on transitions missed while the
 * server was down.
 */
export function startListingScheduler(): NodeJS.Timeout {
    const tick = async () => {
        try {
            const activated = await listingsRepository.activateDueListings();
            const { sold, ended } = await bidsService.finalizeDueListings();
            await notifyEndingSoon();
            if (activated > 0 || sold > 0 || ended > 0) {
                console.log(
                    `Listing scheduler: activated ${activated}, sold ${sold}, ended ${ended}`
                );
            }
        } catch (error) {
            console.error("Listing scheduler tick failed", error);
        }
    };

    void tick();
    const interval = setInterval(tick, TICK_MS);
    interval.unref();
    return interval;
}
