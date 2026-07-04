import { asc, count, eq } from "drizzle-orm";
import { DrizzleDB, PgSchemaType } from "../../db";

export class CategoriesRepository {
    constructor(
        private readonly db: DrizzleDB,
        private readonly schema: PgSchemaType
    ) {}

    async listAll() {
        const table = this.schema.categoriesTable;
        return this.db
            .select()
            .from(table)
            .orderBy(asc(table.sortOrder), asc(table.name));
    }

    async getById(id: string) {
        const [category] = await this.db
            .select()
            .from(this.schema.categoriesTable)
            .where(eq(this.schema.categoriesTable.id, id))
            .limit(1);
        return category ?? null;
    }

    async getBySlug(slug: string) {
        const [category] = await this.db
            .select()
            .from(this.schema.categoriesTable)
            .where(eq(this.schema.categoriesTable.slug, slug))
            .limit(1);
        return category ?? null;
    }

    async createCategory(category: {
        id: string;
        name: string;
        slug: string;
        parentId: string | null;
        sortOrder: number;
    }) {
        const [created] = await this.db
            .insert(this.schema.categoriesTable)
            .values(category)
            .returning();
        return created;
    }

    async updateCategory(
        id: string,
        changes: Partial<{
            name: string;
            slug: string;
            parentId: string | null;
            sortOrder: number;
            isActive: boolean;
        }>
    ) {
        const [updated] = await this.db
            .update(this.schema.categoriesTable)
            .set({ ...changes, updatedAt: new Date() })
            .where(eq(this.schema.categoriesTable.id, id))
            .returning();
        return updated ?? null;
    }

    async deleteCategory(id: string) {
        await this.db
            .delete(this.schema.categoriesTable)
            .where(eq(this.schema.categoriesTable.id, id));
    }

    async countChildren(id: string): Promise<number> {
        const [{ total }] = await this.db
            .select({ total: count() })
            .from(this.schema.categoriesTable)
            .where(eq(this.schema.categoriesTable.parentId, id));
        return total;
    }
}
