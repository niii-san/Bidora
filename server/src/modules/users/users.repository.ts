import { eq } from "drizzle-orm";
import { DrizzleDB, PgSchemaType } from "../../db";
import { UpdateProfileDto } from "./users.types";

export class UsersRepository {
    constructor(
        private readonly db: DrizzleDB,
        private readonly schema: PgSchemaType
    ) {}

    async getUserById(id: string) {
        const [user] = await this.db
            .select()
            .from(this.schema.usersTable)
            .where(eq(this.schema.usersTable.id, id))
            .limit(1);
        return user ?? null;
    }

    async updateProfile(id: string, changes: UpdateProfileDto) {
        const [user] = await this.db
            .update(this.schema.usersTable)
            .set({ ...changes, updatedAt: new Date() })
            .where(eq(this.schema.usersTable.id, id))
            .returning();
        return user ?? null;
    }

    async updateAvatar(id: string, avatarPath: string) {
        const [user] = await this.db
            .update(this.schema.usersTable)
            .set({ avatarPath, updatedAt: new Date() })
            .where(eq(this.schema.usersTable.id, id))
            .returning();
        return user ?? null;
    }
}
