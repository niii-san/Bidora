import { AnalyticsRepository } from "./analytics.repository";
import {
    AdminAnalytics,
    SellerAnalytics,
    SellerListingMetric
} from "./analytics.types";

function pct(numerator: number, denominator: number): number {
    if (denominator <= 0) return 0;
    return Math.round((numerator / denominator) * 100);
}

function isoDaysAgo(days: number): string {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - days);
    return d.toISOString().slice(0, 10);
}

export class AnalyticsService {
    constructor(private readonly repository: AnalyticsRepository) {}

    async sellerAnalytics(sellerId: string): Promise<SellerAnalytics> {
        const rows = await this.repository.sellerListings(sellerId);
        const watchCounts = await this.repository.watchCounts(
            rows.map((row) => row.id)
        );

        const listings: SellerListingMetric[] = rows.map((row) => {
            const sold = row.status === "sold";
            const watches = watchCounts.get(row.id) ?? 0;
            return {
                listingId: row.id,
                title: row.title,
                status: row.status,
                views: row.views,
                bids: row.bids,
                watches,
                conversionPercent: pct(row.bids, row.views),
                sold,
                finalPrice: sold ? row.currentPrice : null
            };
        });

        const totals = listings.reduce(
            (acc, l) => ({
                listings: acc.listings + 1,
                views: acc.views + l.views,
                bids: acc.bids + l.bids,
                watches: acc.watches + l.watches,
                sold: acc.sold + (l.sold ? 1 : 0),
                gmv: acc.gmv + (l.finalPrice ?? 0)
            }),
            { listings: 0, views: 0, bids: 0, watches: 0, sold: 0, gmv: 0 }
        );

        return {
            totals: {
                ...totals,
                conversionPercent: pct(totals.bids, totals.views)
            },
            listings
        };
    }

    async adminAnalytics(): Promise<AdminAnalytics> {
        const [
            gmv,
            activeAuctions,
            totalUsers,
            totalOrders,
            openDisputes,
            totalDisputes,
            dau,
            wau,
            categories
        ] = await Promise.all([
            this.repository.gmv(),
            this.repository.activeAuctions(),
            this.repository.totalUsers(),
            this.repository.totalOrders(),
            this.repository.openDisputes(),
            this.repository.totalDisputes(),
            this.repository.activeUsersSince(isoDaysAgo(0)),
            this.repository.activeUsersSince(isoDaysAgo(6)),
            this.repository.categoryPerformance()
        ]);

        return {
            gmv,
            activeAuctions,
            totalUsers,
            dau,
            wau,
            totalOrders,
            openDisputes,
            disputeRatePercent: pct(totalDisputes, totalOrders),
            categories
        };
    }
}
