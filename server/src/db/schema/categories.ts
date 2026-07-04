import { pgTable, AnyPgColumn } from "drizzle-orm/pg-core";

// Nested taxonomy: top-level categories have parentId = null
export const categoriesTable = pgTable("categories", (t) => ({
    id: t.varchar().primaryKey().notNull(),
    name: t.varchar("name", { length: 80 }).notNull(),
    slug: t.varchar("slug", { length: 100 }).notNull().unique(),
    parentId: t
        .varchar("parent_id")
        .references((): AnyPgColumn => categoriesTable.id, {
            onDelete: "restrict"
        }),
    sortOrder: t.integer("sort_order").default(0).notNull(),
    isActive: t.boolean("is_active").default(true).notNull(),
    createdAt: t.timestamp("created_at").defaultNow().notNull(),
    updatedAt: t.timestamp("updated_at").defaultNow().notNull()
}));
