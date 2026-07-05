import { listingsRepository } from "../modules/listings/listings.composition";
import { bidsService } from "../modules/bids/bids.composition";

const TICK_MS = 30_000;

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
