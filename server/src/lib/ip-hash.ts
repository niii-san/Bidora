import { createHmac } from "crypto";
import { ENV } from "../config/env";

// Keyed hash of a client IP. We never persist raw IPs; the HMAC lets us
// compare two requests' origins (e.g. seller vs bidder) without storing PII.
export function hashIp(ip: string | undefined | null): string | null {
    if (!ip) return null;
    const normalized = ip.trim();
    if (!normalized) return null;
    return createHmac("sha256", ENV.AUTH_ACCESS_TOKEN_SECRET)
        .update(`ip:${normalized}`)
        .digest("hex")
        .slice(0, 64);
}
