import {
    BidIncrementsRepository,
    TierInput
} from "./bid-increments.repository";
import { HttpError } from "../../utils";
import { ErrorCodes } from "../../constants";

export interface BidIncrementTier {
    upToAmount: number | null;
    increment: number;
}

/**
 * Given the ladder and a current price, returns the minimum raise.
 * Exported for the bidding logic to reuse.
 */
export function resolveIncrement(
    tiers: BidIncrementTier[],
    currentPrice: number
): number {
    for (const tier of tiers) {
        if (tier.upToAmount === null || currentPrice < tier.upToAmount) {
            return tier.increment;
        }
    }
    // an empty/malformed ladder should never happen (seeded + validated)
    return 1;
}

export class BidIncrementsService {
    constructor(private readonly repository: BidIncrementsRepository) {}

    async listTiers(): Promise<BidIncrementTier[]> {
        const rows = await this.repository.listTiers();
        return rows.map((row) => ({
            upToAmount: row.upToAmount,
            increment: row.increment
        }));
    }

    /**
     * Replaces the ladder. Tiers must be sorted ascending by upToAmount,
     * strictly increasing, with exactly one catch-all (null) at the end.
     */
    async replaceTiers(tiers: TierInput[]): Promise<BidIncrementTier[]> {
        if (!Array.isArray(tiers) || tiers.length === 0) {
            throw invalidTiersError("At least one tier is required");
        }

        for (const tier of tiers) {
            if (
                !Number.isInteger(tier.increment) ||
                tier.increment < 1 ||
                tier.increment > 10_000_000
            ) {
                throw invalidTiersError(
                    "Every increment must be a positive integer"
                );
            }
            if (
                tier.upToAmount !== null &&
                (!Number.isInteger(tier.upToAmount) || tier.upToAmount < 1)
            ) {
                throw invalidTiersError(
                    "upToAmount must be a positive integer or null for the catch-all tier"
                );
            }
        }

        const catchAlls = tiers.filter((tier) => tier.upToAmount === null);
        if (
            catchAlls.length !== 1 ||
            tiers[tiers.length - 1]?.upToAmount !== null
        ) {
            throw invalidTiersError(
                "Exactly one catch-all tier (upToAmount = null) is required, and it must be last"
            );
        }

        for (let i = 1; i < tiers.length - 1; i++) {
            if (tiers[i].upToAmount! <= tiers[i - 1].upToAmount!) {
                throw invalidTiersError(
                    "Tiers must be sorted by strictly increasing upToAmount"
                );
            }
        }

        const rows = await this.repository.replaceTiers(tiers);
        return rows.map((row) => ({
            upToAmount: row.upToAmount,
            increment: row.increment
        }));
    }
}

function invalidTiersError(message: string) {
    return new HttpError(
        400,
        ErrorCodes.input.invalid.code,
        message,
        [
            {
                field: "tiers",
                code: ErrorCodes.input.invalid.code,
                message
            }
        ]
    );
}
