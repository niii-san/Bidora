import { eq, sql } from "drizzle-orm";
import { CreateUserType } from "./auth.types";
import { DrizzleDB, PgSchemaType } from "../../db";

export class AuthRepository {
    constructor(
        private readonly db: DrizzleDB,
        private readonly schema: PgSchemaType
    ) {}

    async createUser(user: CreateUserType) {
        const [createdUser] = await this.db
            .insert(this.schema.usersTable)
            .values(user)
            .returning();
        return createdUser;
    }

    async getUserByEmailAddress(emailAddress: string) {
        const [user] = await this.db
            .select()
            .from(this.schema.usersTable)
            .where(eq(this.schema.usersTable.emailAddress, emailAddress))
            .limit(1);
        return user ?? null;
    }

    async getUserById(id: string) {
        const [user] = await this.db
            .select()
            .from(this.schema.usersTable)
            .where(eq(this.schema.usersTable.id, id))
            .limit(1);
        return user ?? null;
    }

    async recordFailedLoginAttempt(id: string) {
        const [updatedUser] = await this.db
            .update(this.schema.usersTable)
            .set({
                loginAttempts: sql`${this.schema.usersTable.loginAttempts} + 1`,
                lastLoginAttemptAt: new Date()
            })
            .where(eq(this.schema.usersTable.id, id))
            .returning();

        return updatedUser.loginAttempts;
    }

    async resetUserLoginAttempts(id: string) {
        const [updatedUser] = await this.db
            .update(this.schema.usersTable)
            .set({
                loginAttempts: 0,
                lastLoginAttemptAt: null
            })
            .where(eq(this.schema.usersTable.id, id))
            .returning();

        return updatedUser.loginAttempts;
    }
}
