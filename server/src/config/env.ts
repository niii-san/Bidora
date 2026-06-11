import dotenv from "dotenv";

dotenv.config({ quiet: true });

export const ENV = {
    PORT: envRequired("PORT"),
    NODE_ENV: envRequired("NODE_ENV")
};

function envRequired(name: string): string {
    const value = process.env[name];
    if (!value) {
        throw new Error(
            `Environment variable ${name} is required but is not set, FILE: 'root/.env'`
        );
    }
    return value;
}
