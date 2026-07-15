export interface SellerListingMetric {
    listingId: string;
    title: string;
    status: string;
    views: number;
    bids: number;
    watches: number;
    /** bids ÷ views, as a whole percent */
    conversionPercent: number;
    sold: boolean;
    finalPrice: number | null;
}

export interface SellerAnalytics {
    totals: {
        listings: number;
        views: number;
        bids: number;
        watches: number;
        sold: number;
        gmv: number;
        conversionPercent: number;
    };
    listings: SellerListingMetric[];
}

export interface CategoryPerformance {
    name: string;
    activeListings: number;
    sold: number;
    gmv: number;
}

export interface AdminAnalytics {
    gmv: number;
    activeAuctions: number;
    totalUsers: number;
    dau: number;
    wau: number;
    totalOrders: number;
    openDisputes: number;
    disputeRatePercent: number;
    categories: CategoryPerformance[];
}
