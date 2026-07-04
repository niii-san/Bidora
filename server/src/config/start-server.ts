import app from "../app";
import { initializePostgresDatabase } from "../db";
import { bootstrapAdminUser } from "../lib/bootstrap-admin";
import { bootstrapDefaults } from "../lib/bootstrap-defaults";
import { startListingScheduler } from "../lib/listing-scheduler";
import { ensureStorageDirs } from "../lib/storage";
import { ENV } from "./env";
import { connectRedisClient } from "./redis-client";

export const startServer = async () => {
    try {
        ensureStorageDirs();
        await initializePostgresDatabase();
        await connectRedisClient();
        await bootstrapAdminUser();
        await bootstrapDefaults();
        startListingScheduler();

        app.listen(ENV.PORT, async () => {
            console.log(
                `Server is running on port ':${ENV.PORT}' in '${ENV.NODE_ENV}' environment`
            );
        });
    } catch (error) {
        console.log(
            `ERROR! Failed to start Server, Something went wrong`,
            error
        );
    }
};
