import app from "../app";
import { initializePostgresDatabase } from "../db";
import { ENV } from "./env";
import { connectRedisClient } from "./redis-client";

export const startServer = async () => {
    try {
        await initializePostgresDatabase();
        await connectRedisClient();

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
