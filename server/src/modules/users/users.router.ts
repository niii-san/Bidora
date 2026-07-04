import { Router } from "express";
import { requireAuth } from "../../middlewares";
import { createImageUpload } from "../../lib";
import { AppRequirements } from "../../constants";
import { usersController } from "./users.composition";

const avatarUpload = createImageUpload(
    AppRequirements.media.avatar.maxSizeMb.value
);

export const usersRouter = Router();

usersRouter.patch("/me", requireAuth, usersController.updateMyProfile);
usersRouter.put(
    "/me/avatar",
    requireAuth,
    avatarUpload.single("avatar"),
    usersController.updateMyAvatar
);
usersRouter.get("/:id", usersController.getPublicProfile);
