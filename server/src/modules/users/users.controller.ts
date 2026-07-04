import { Request, Response } from "express";
import { asyncHandler, HttpError, HttpSuccess } from "../../utils";
import { UsersService } from "./users.service";
import { AppRequirements, ErrorCodes } from "../../constants";
import { ErrorDetail } from "../../types";
import { UpdateProfileDto } from "./users.types";
import { StorageDirs, processAndStoreImage } from "../../lib";

export class UsersController {
    constructor(private service: UsersService) {}

    getPublicProfile = asyncHandler(async (req: Request, res: Response) => {
        const profile = await this.service.getPublicProfile(
            String(req.params.id)
        );

        return res
            .status(200)
            .json(new HttpSuccess(200, "User profile", { profile }, req.meta));
    });

    updateMyProfile = asyncHandler(async (req: Request, res: Response) => {
        const { fullName, bio, location } = req.body ?? {};
        const requirements = AppRequirements.auth;
        const profileRequirements = AppRequirements.profile;
        const errors: ErrorDetail[] = [];
        const changes: UpdateProfileDto = {};

        if (fullName !== undefined) {
            const trimmed = String(fullName).trim();
            if (trimmed.length < requirements.fullName.length.min.value) {
                errors.push({
                    field: "fullName",
                    code: ErrorCodes.input.invalid.code,
                    message: requirements.fullName.length.min.errorMessage
                });
            }
            if (trimmed.length > requirements.fullName.length.max.value) {
                errors.push({
                    field: "fullName",
                    code: ErrorCodes.input.invalid.code,
                    message: requirements.fullName.length.max.errorMessage
                });
            }
            changes.fullName = trimmed;
        }

        if (bio !== undefined) {
            const trimmed = String(bio ?? "").trim();
            if (trimmed.length > profileRequirements.bio.length.max.value) {
                errors.push({
                    field: "bio",
                    code: ErrorCodes.input.invalid.code,
                    message: profileRequirements.bio.length.max.errorMessage
                });
            }
            changes.bio = trimmed || null;
        }

        if (location !== undefined) {
            const trimmed = String(location ?? "").trim();
            if (
                trimmed.length > profileRequirements.location.length.max.value
            ) {
                errors.push({
                    field: "location",
                    code: ErrorCodes.input.invalid.code,
                    message:
                        profileRequirements.location.length.max.errorMessage
                });
            }
            changes.location = trimmed || null;
        }

        if (errors.length > 0) {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                "Input validations failed",
                errors
            );
        }

        if (Object.keys(changes).length === 0) {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                "Nothing to update",
                []
            );
        }

        const user = await this.service.updateMyProfile(
            req.user!.id,
            changes
        );

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "Profile updated successfully",
                    { user },
                    req.meta
                )
            );
    });

    updateMyAvatar = asyncHandler(async (req: Request, res: Response) => {
        if (!req.file) {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                "Input validations failed",
                [
                    {
                        field: "avatar",
                        code: ErrorCodes.input.invalid.code,
                        message: "An image file is required"
                    }
                ]
            );
        }

        const avatarPath = await processAndStoreImage(
            req.file.buffer,
            StorageDirs.avatars,
            {
                maxDimension: AppRequirements.media.avatar.maxDimension.value
            }
        );

        const user = await this.service.updateMyAvatar(
            req.user!.id,
            avatarPath
        );

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "Avatar updated successfully",
                    { user },
                    req.meta
                )
            );
    });
}
