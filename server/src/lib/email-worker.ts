import { notificationsRepository } from "../modules/notifications/notifications.composition";
import { sendMail } from "./mailer";

const TICK_MS = 15_000;
const BATCH = 20;
// A queued email is retried up to this many times before it is parked as
// `failed` for manual inspection.
const MAX_ATTEMPTS = 5;

let running = false;

/**
 * Drains the durable email_outbox: claims a batch of pending messages, sends
 * each over Gmail SMTP, and records the outcome. A running flag prevents
 * overlapping ticks; sends are best-effort with per-message retry so one bad
 * address never blocks the queue.
 */
export function startEmailWorker(): NodeJS.Timeout {
    const tick = async () => {
        if (running) return;
        running = true;
        try {
            const pending = await notificationsRepository.claimPendingEmails(
                BATCH,
                MAX_ATTEMPTS
            );
            for (const email of pending) {
                try {
                    await sendMail({
                        to: email.toEmail,
                        subject: email.subject,
                        html: email.html,
                        text: email.text ?? undefined
                    });
                    await notificationsRepository.markEmailSent(email.id);
                } catch (err) {
                    const message =
                        err instanceof Error ? err.message : String(err);
                    await notificationsRepository.markEmailFailed(
                        email.id,
                        message,
                        MAX_ATTEMPTS
                    );
                    console.error(
                        `Email send failed (id=${email.id})`,
                        message
                    );
                }
            }
        } catch (error) {
            console.error("Email worker tick failed", error);
        } finally {
            running = false;
        }
    };

    const interval = setInterval(tick, TICK_MS);
    interval.unref();
    return interval;
}
