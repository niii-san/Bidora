import { eq } from "drizzle-orm";
import { pgdb, pgSchema } from "../db";
// concrete module import — the config barrel re-exports start-server, which
// (indirectly) imports this file: a circular import
import { ENV } from "../config/env";

/**
 * Promotes the account matching ADMIN_EMAIL to admin at startup. If the
 * account doesn't exist yet, signup handles the promotion instead
 * (see AuthService.signupUser).
 */
export async function bootstrapAdminUser(): Promise<void> {
    const emailAddress = ENV.ADMIN_EMAIL.trim().toLowerCase();

    const [user] = await pgdb
        .select()
        .from(pgSchema.usersTable)
        .where(eq(pgSchema.usersTable.emailAddress, emailAddress))
        .limit(1);

    if (!user) {
        console.log(
            `Admin bootstrap: no account for '${emailAddress}' yet — it will be promoted when it signs up`
        );
        return;
    }

    if (user.role === "admin") return;

    await pgdb
        .update(pgSchema.usersTable)
        .set({ role: "admin", updatedAt: new Date() })
        .where(eq(pgSchema.usersTable.id, user.id));

    console.log(`Admin bootstrap: promoted '${emailAddress}' to admin`);
}
