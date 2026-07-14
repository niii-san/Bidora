export type ReviewAuthorRole = "buyer" | "seller";

export interface ReviewView {
    id: string;
    orderId: string;
    author: { id: string; fullName: string };
    subjectId: string;
    authorRole: ReviewAuthorRole;
    rating: number;
    comment: string | null;
    createdAt: Date;
}

export interface RatingSummary {
    /** mean rating, rounded to 1 dp; 0 when there are no reviews */
    average: number;
    count: number;
}
