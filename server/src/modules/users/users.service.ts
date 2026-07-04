import { UsersRepository } from "./users.repository";
import { PublicProfile, UpdateProfileDto } from "./users.types";
import {
    HttpError,
    sanitizeUser,
    PublicUser,
    avatarUrlFor
} from "../../utils";
import { ErrorCodes } from "../../constants";
import { StorageDirs, deleteStoredFile, resolveStoredFile } from "../../lib";
import { pgSchema } from "../../db";

type UserRow = typeof pgSchema.usersTable.$inferSelect;

function toPublicProfile(user: UserRow): PublicProfile {
    return {
        id: user.id,
        fullName: user.fullName,
        avatarUrl: avatarUrlFor(user.avatarPath),
        bio: user.bio,
        location: user.location,
        ratingAverage:
            user.ratingCount > 0
                ? Math.round((user.ratingSum / user.ratingCount) * 10) / 10
                : null,
        ratingCount: user.ratingCount,
        completedTransactionCount: user.completedTransactionCount,
        sellerVerified: user.sellerVerifiedAt !== null,
        memberSince: user.createdAt
    };
}

function userNotFoundError() {
    return new HttpError(
        404,
        ErrorCodes.resource.notFound.code,
        "User not found",
        []
    );
}

export class UsersService {
    constructor(private readonly repository: UsersRepository) {}

    async getPublicProfile(userId: string): Promise<PublicProfile> {
        const user = await this.repository.getUserById(userId);
        // Suspended accounts disappear from the public site entirely
        if (!user || user.status === "suspended") throw userNotFoundError();
        return toPublicProfile(user);
    }

    async updateMyProfile(
        userId: string,
        dto: UpdateProfileDto
    ): Promise<PublicUser> {
        const user = await this.repository.updateProfile(userId, dto);
        if (!user) throw userNotFoundError();
        return sanitizeUser(user);
    }

    /**
     * `avatarPath` must already be stored in StorageDirs.avatars by the
     * upload pipeline. The previous avatar file is deleted best-effort.
     */
    async updateMyAvatar(
        userId: string,
        avatarPath: string
    ): Promise<PublicUser> {
        const existing = await this.repository.getUserById(userId);
        if (!existing) throw userNotFoundError();

        const user = await this.repository.updateAvatar(userId, avatarPath);
        if (!user) throw userNotFoundError();

        if (existing.avatarPath && existing.avatarPath !== avatarPath) {
            try {
                await deleteStoredFile(
                    resolveStoredFile(StorageDirs.avatars, existing.avatarPath)
                );
            } catch {
                // best effort — an orphaned file must not fail the request
            }
        }

        return sanitizeUser(user);
    }
}
