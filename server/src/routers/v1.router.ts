import { Router } from "express";
import { authRouter } from "../modules/auth";
import { adminRouter } from "../modules/admin";
import { usersRouter } from "../modules/users";
import {
    sellerVerificationRouter,
    sellerVerificationAdminRouter
} from "../modules/seller-verification";
import {
    categoriesRouter,
    categoriesAdminRouter
} from "../modules/categories";
import { settingsRouter, settingsAdminRouter } from "../modules/settings";
import {
    bidIncrementsRouter,
    bidIncrementsAdminRouter
} from "../modules/bid-increments";
import { listingsRouter, listingsAdminRouter } from "../modules/listings";
import { bidsRouter, bidsAdminRouter } from "../modules/bids";
import { walletRouter, walletAdminRouter } from "../modules/wallet";
import {
    watchlistRouter,
    listingWatchRouter
} from "../modules/watchlist";
import { realtimeRouter } from "../modules/realtime";
import { notificationsRouter } from "../modules/notifications";
import { ordersRouter } from "../modules/orders";
import {
    orderMessagesRouter,
    listingQuestionsRouter,
    questionsRouter
} from "../modules/messaging";
import {
    orderReviewsRouter,
    userReviewsRouter
} from "../modules/reviews";
import { reportsRouter, reportsAdminRouter } from "../modules/reports";
import {
    orderDisputesRouter,
    disputesAdminRouter
} from "../modules/disputes";
import { auditAdminRouter } from "../modules/audit";
import {
    analyticsRouter,
    analyticsAdminRouter
} from "../modules/analytics";

export const v1Router = Router();

v1Router.use("/auth", authRouter);
v1Router.use("/users", userReviewsRouter);
v1Router.use("/users", usersRouter);
v1Router.use("/seller-verification", sellerVerificationRouter);
v1Router.use("/categories", categoriesRouter);
v1Router.use("/settings", settingsRouter);
v1Router.use("/bid-increments", bidIncrementsRouter);
v1Router.use("/listings", bidsRouter);
v1Router.use("/listings", listingWatchRouter);
v1Router.use("/listings", listingQuestionsRouter);
v1Router.use("/listings", listingsRouter);
v1Router.use("/watchlist", watchlistRouter);
v1Router.use("/realtime", realtimeRouter);
v1Router.use("/notifications", notificationsRouter);
v1Router.use("/orders", ordersRouter);
v1Router.use("/orders", orderMessagesRouter);
v1Router.use("/orders", orderReviewsRouter);
v1Router.use("/orders", orderDisputesRouter);
v1Router.use("/questions", questionsRouter);
v1Router.use("/reports", reportsRouter);
v1Router.use("/analytics", analyticsRouter);
v1Router.use("/wallet", walletRouter);

// admin/moderator area — specific routers must be mounted before the
// admin-only /admin router or its requireRole("admin") gate would run
// first and block moderators
v1Router.use("/admin/seller-verifications", sellerVerificationAdminRouter);
v1Router.use("/admin/reports", reportsAdminRouter);
v1Router.use("/admin/disputes", disputesAdminRouter);
v1Router.use("/admin/audit-logs", auditAdminRouter);
v1Router.use("/admin/analytics", analyticsAdminRouter);
v1Router.use("/admin/listings", listingsAdminRouter);
v1Router.use("/admin/categories", categoriesAdminRouter);
v1Router.use("/admin/settings", settingsAdminRouter);
v1Router.use("/admin/bid-increments", bidIncrementsAdminRouter);
v1Router.use("/admin", bidsAdminRouter);
v1Router.use("/admin", walletAdminRouter);
v1Router.use("/admin", adminRouter);
