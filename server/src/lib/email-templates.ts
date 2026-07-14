import { ENV } from "../config/env";

export interface NotificationEmailInput {
    recipientName: string;
    title: string;
    body: string;
    // absolute or client-relative ("/listings/x") link for the CTA button
    ctaUrl?: string | null;
    ctaLabel?: string;
}

export interface RenderedEmail {
    subject: string;
    html: string;
    text: string;
}

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function absoluteUrl(url: string): string {
    if (/^https?:\/\//i.test(url)) return url;
    return `${ENV.CLIENT_BASE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

// A single branded layout. The in-app notification's title/body double as the
// email content so copy stays in one place; an optional CTA deep-links back
// into the client. Emerald matches the app theme.
export function renderNotificationEmail(
    input: NotificationEmailInput
): RenderedEmail {
    const { recipientName, title, body } = input;
    const ctaLabel = input.ctaLabel ?? "View on Bidora";
    const ctaUrl = input.ctaUrl ? absoluteUrl(input.ctaUrl) : null;

    const button = ctaUrl
        ? `<tr><td style="padding:8px 0 4px;">
            <a href="${escapeHtml(ctaUrl)}" style="display:inline-block;background:#0f7a52;color:#ffffff;text-decoration:none;font-weight:600;padding:11px 22px;border-radius:8px;font-size:14px;">${escapeHtml(ctaLabel)}</a>
           </td></tr>`
        : "";

    const html = `<!doctype html>
<html>
  <body style="margin:0;background:#f4f4f2;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1c1917;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f2;padding:24px 0;">
      <tr><td align="center">
        <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e7e5e4;">
          <tr><td style="background:#0f7a52;padding:18px 28px;">
            <span style="color:#ffffff;font-size:18px;font-weight:700;letter-spacing:-0.02em;">Bidora</span>
          </td></tr>
          <tr><td style="padding:28px;">
            <p style="margin:0 0 6px;font-size:13px;color:#78716c;">Hi ${escapeHtml(recipientName)},</p>
            <h1 style="margin:0 0 10px;font-size:19px;line-height:1.3;color:#1c1917;">${escapeHtml(title)}</h1>
            <p style="margin:0 0 18px;font-size:15px;line-height:1.5;color:#44403c;">${escapeHtml(body)}</p>
            <table role="presentation" cellpadding="0" cellspacing="0">${button}</table>
          </td></tr>
          <tr><td style="padding:16px 28px;border-top:1px solid #e7e5e4;background:#fafaf9;">
            <p style="margin:0;font-size:12px;color:#a8a29e;">You're receiving this because of your Bidora notification settings. Manage them at ${escapeHtml(ENV.CLIENT_BASE_URL)}/settings.</p>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;

    const text = `Hi ${recipientName},\n\n${title}\n\n${body}${
        ctaUrl ? `\n\n${ctaLabel}: ${ctaUrl}` : ""
    }\n\n— Bidora`;

    return { subject: title, html, text };
}
