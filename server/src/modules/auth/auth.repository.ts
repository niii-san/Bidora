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

    async findUserByEmailAddress(emailAddress: string) {
        const [user] = await this.db
            .select()
            .from(this.schema.usersTable)
            .where(eq(this.schema.usersTable.emailAddress, emailAddress))
            .limit(1);
        return user ?? null;
    }
}
