import { pgTable, pgEnum } from "drizzle-orm/pg-core";

export const userRoleEnum = pgEnum("user_role", ["user", "moderator", "admin"]);

export const userStatusEnum = pgEnum("user_status", ["active", "suspended"]);

export const usersTable = pgTable("users", (t) => ({
    id: t.varchar().primaryKey().notNull(),
    fullName: t.varchar("full_name").notNull(),
    phoneNumber: t.varchar("phone_number", { length: 20 }).notNull(),
    emailAddress: t.varchar("email_address").notNull(),
    isEmailAddressVerified: t.boolean("is_email_verified").default(false),
    loginAttempts: t.integer("login_attempts").default(0).notNull(),
    lastLoginAttemptAt: t.timestamp("last_login_attempt_at"),
    password: t.varchar().notNull(),
    role: userRoleEnum("role").default("user").notNull(),
    status: userStatusEnum("status").default("active").notNull(),
    avatarPath: t.varchar("avatar_path"),
    // set when a KYC submission is approved — the "verified seller" badge
    sellerVerifiedAt: t.timestamp("seller_verified_at"),
    bio: t.varchar("bio", { length: 500 }),
    location: t.varchar("location", { length: 120 }),
    // wallet balance in whole NPR; the spendable amount is balance minus
    // active wallet_holds — never let a debit take available below zero
    balance: t.integer("balance").default(0).notNull(),
    // rating kept as sum+count so future reviews can update it atomically;
    // average is derived
    ratingSum: t.integer("rating_sum").default(0).notNull(),
    ratingCount: t.integer("rating_count").default(0).notNull(),
    completedTransactionCount: t
        .integer("completed_transaction_count")
        .default(0)
        .notNull(),
    suspendedAt: t.timestamp("suspended_at"),
    suspensionReason: t.varchar("suspension_reason", { length: 500 }),
    createdAt: t.timestamp("created_at").defaultNow().notNull(),
    updatedAt: t.timestamp("updated_at").defaultNow().notNull()
}));
