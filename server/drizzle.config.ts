import { defineConfig } from "drizzle-kit";

import { ENV } from "./src/config/env";

export default defineConfig({
    out: "./drizzle",
    schema: "./src/db/schema",
    dialect: "postgresql",
    dbCredentials: {
        url: ENV.POSTGRES_DATABASE_URL
    }
});
