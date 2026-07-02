import { pgTable } from "drizzle-orm/pg-core";

export const usersTable = pgTable("users", (t) => ({
    id: t.varchar().primaryKey().notNull(),
    fullName: t.varchar("full_name").notNull(),
    phoneNumber: t.varchar("phone_number", { length: 20 }).notNull(),
    emailAddress: t.varchar("email_address").notNull(),
    isEmailAddressVerified: t.boolean("is_email_verified").default(false),
    loginAttempts: t.integer("login_attempts").default(0).notNull(),
    lastLoginAttemptAt: t.timestamp("last_login_attempt_at"),
    password: t.varchar().notNull()
}));
