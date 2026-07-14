import nodemailer, { Transporter } from "nodemailer";
import { ENV } from "../config/env";

// Import the concrete env module (not the config barrel) — the barrel
// re-exports start-server, which pulls in the routers: a circular import.

export interface OutgoingEmail {
    to: string;
    subject: string;
    html: string;
    text?: string;
}

let transporter: Transporter | null = null;

// Built once, lazily — Gmail SMTP over an app password. Nodemailer pools
// connections so the outbox worker can drain a batch without reconnecting.
function getTransporter(): Transporter {
    if (!transporter) {
        transporter = nodemailer.createTransport({
            service: "gmail",
            pool: true,
            auth: {
                user: ENV.GMAIL_USER,
                pass: ENV.GMAIL_APP_PASSWORD
            }
        });
    }
    return transporter;
}

// Sends immediately and throws on failure — callers (the outbox worker)
// own the retry/persistence policy.
export async function sendMail(email: OutgoingEmail): Promise<void> {
    await getTransporter().sendMail({
        from: ENV.MAIL_FROM,
        to: email.to,
        subject: email.subject,
        html: email.html,
        text: email.text
    });
}
