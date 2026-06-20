import dotenv from "dotenv";

dotenv.config({ quiet: true });

export const ENV = {
    PORT: envRequired("PORT"),
    NODE_ENV: envRequired("NODE_ENV"),
    ALLOWED_ORIGINS: envRequired("ALLOWED_ORIGINS").split(","),
    POSTGRES_DATABASE_URL: envRequired("POSTGRES_DATABASE_URL"),
    MONGO_DATABASE_URL: envRequired("MONGO_DATABASE_URL")
};

function envRequired(name: string): string {
    const value = process.env[name];
    if (!value) {
        throw new Error(
            `Environment variable ${name} is required but is not set, FILE: '/.env'`
        );
    }
    return value;
}
