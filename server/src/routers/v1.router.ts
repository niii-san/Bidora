import { Router } from "express";
import { authRouter } from "../modules/auth";
import { adminRouter } from "../modules/admin";
import { usersRouter } from "../modules/users";
import {
    sellerVerificationRouter,
    sellerVerificationAdminRouter
} from "../modules/seller-verification";

export const v1Router = Router();

v1Router.use("/auth", authRouter);
v1Router.use("/users", usersRouter);
v1Router.use("/seller-verification", sellerVerificationRouter);

// admin/moderator area — specific routers must be mounted before the
// admin-only /admin router or its requireRole("admin") gate would run
// first and block moderators
v1Router.use("/admin/seller-verifications", sellerVerificationAdminRouter);
v1Router.use("/admin", adminRouter);
