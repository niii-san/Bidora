import dotenv from "dotenv";

dotenv.config({ quiet: true });

export const ENV = {
    PORT: envRequired("PORT"),
    NODE_ENV: envRequired("NODE_ENV"),
    ALLOWED_ORIGINS: envRequired("ALLOWED_ORIGINS").split(","),
    POSTGRES_DATABASE_URL: envRequired("POSTGRES_DATABASE_URL"),

    AUTH_ACCESS_TOKEN_SECRET: envRequired("AUTH_ACCESS_TOKEN_SECRET"),
    AUTH_ACCESS_TOKEN_EXPIRY: envRequired("AUTH_ACCESS_TOKEN_EXPIRY"),
    AUTH_REFRESH_TOKEN_SECRET: envRequired("AUTH_REFRESH_TOKEN_SECRET"),
    AUTH_REFRESH_TOKEN_EXPIRY: envRequired("AUTH_REFRESH_TOKEN_EXPIRY"),
    AUTH_ALLOWED_LOGIN_ATTEMPTS: parseInt(
        envRequired("AUTH_ALLOWED_LOGIN_ATTEMPTS")
    ),

    // Account with this email is promoted to admin (at startup or signup)
    ADMIN_EMAIL: envRequired("ADMIN_EMAIL"),

    // Root directory for uploaded files, resolved against the server cwd
    STORAGE_DIR: envRequired("STORAGE_DIR"),

    // Outbound email (Gmail SMTP via an app password). MAIL_FROM is the
    // visible sender, e.g. "Bidora <no-reply@bidora.app>".
    GMAIL_USER: envRequired("GMAIL_USER"),
    GMAIL_APP_PASSWORD: envRequired("GMAIL_APP_PASSWORD"),
    MAIL_FROM: envRequired("MAIL_FROM"),

    // Public base URL of the Next.js client, used to build links in emails
    CLIENT_BASE_URL: envRequired("CLIENT_BASE_URL")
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
