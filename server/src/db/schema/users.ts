import { pgTable } from "drizzle-orm/pg-core";

export const usersTable = pgTable("users", (t) => ({
    id: t.integer().primaryKey().generatedAlwaysAsIdentity(),
    full_name: t.varchar().notNull(),
    phone_number: t.integer().notNull(),
    email: t.varchar().notNull(),
    password: t.varchar().notNull()
}));
