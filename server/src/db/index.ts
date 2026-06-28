import { drizzle } from "drizzle-orm/node-postgres";
import { ENV } from "../config";
import { Pool } from "pg";
import * as schema from "./schema";

const pool = new Pool({ connectionString: ENV.POSTGRES_DATABASE_URL });

const pgdb = drizzle(pool, { schema });

async function initializePostgresDatabase() {
    try {
        await pgdb.execute("select 1");
        console.log(`Postgres database connected successfully`);
    } catch (error) {
        console.log(`Postgres database connection Error!!`, error);
    }
}

export type DrizzleDB = typeof pgdb;
export type PgSchemaType = typeof schema;

export { initializePostgresDatabase, schema as pgSchema, pgdb };
