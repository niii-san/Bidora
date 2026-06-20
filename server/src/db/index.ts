import { drizzle } from "drizzle-orm/node-postgres";
import { ENV } from "../config";

export const pgdb = drizzle(ENV.POSTGRES_DATABASE_URL);

export async function initializePostgresDatabase() {
    try {
        await pgdb.execute("select 1");
        console.log(`Postgres database connected successfully`);
    } catch (error) {
        console.log(`Postgres database connection Error!!`, error);
    }
}
