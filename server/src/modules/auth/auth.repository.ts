import { eq } from "drizzle-orm";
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

    async increaseUserLoginAttempts(id: string) {
        const [user] = await this.db
            .select()
            .from(this.schema.usersTable)
            .where(eq(this.schema.usersTable.id, id))
            .limit(1);

        const updatedLoginAttempts = user.loginAttempts + 1;

        const [updatedUser] = await this.db
            .update(this.schema.usersTable)
            .set({
                loginAttempts: updatedLoginAttempts
            })
            .where(eq(this.schema.usersTable.id, id))
            .returning();

        return updatedUser.loginAttempts;
    }

    async resetUserLoginAttempts(id: string) {
        const [updatedUser] = await this.db
            .update(this.schema.usersTable)
            .set({
                loginAttempts: 0
            })
            .where(eq(this.schema.usersTable.id, id))
            .returning();

        return updatedUser.loginAttempts;
    }

    async updateUserLastLoginAttemptAt(id: string, timestamp: Date | null) {
        const [updateUser] = await this.db
            .update(this.schema.usersTable)
            .set({
                lastLoginAttemptAt: timestamp
            })
            .where(eq(this.schema.usersTable.id, id))
            .returning();

        return updateUser.lastLoginAttemptAt;
    }
}
