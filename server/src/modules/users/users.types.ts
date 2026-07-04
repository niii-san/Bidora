export interface UpdateProfileDto {
    fullName?: string;
    bio?: string | null;
    location?: string | null;
}

/**
 * What anyone may see about a user. Deliberately excludes email address
 * and phone number — those are private to the account owner.
 */
export interface PublicProfile {
    id: string;
    fullName: string;
    avatarUrl: string | null;
    bio: string | null;
    location: string | null;
    ratingAverage: number | null;
    ratingCount: number;
    completedTransactionCount: number;
    sellerVerified: boolean;
    memberSince: Date;
}
