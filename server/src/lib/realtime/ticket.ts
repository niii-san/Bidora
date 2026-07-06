import jwt from "jsonwebtoken";
// concrete import — the config barrel would be circular here
import { ENV } from "../../config/env";

// Short-lived, single-purpose token minted by an authenticated REST call
// and handed to the browser so the WebSocket handshake can identify the
// user without exposing the httpOnly session cookie cross-origin.
const TICKET_TTL_SECONDS = 60;

export interface WsTicketPayload {
    sub: string;
    typ: "ws";
}

export function signWsTicket(userId: string): string {
    return jwt.sign({ sub: userId, typ: "ws" }, ENV.AUTH_ACCESS_TOKEN_SECRET, {
        expiresIn: TICKET_TTL_SECONDS
    });
}

export function verifyWsTicket(token: string): { sub: string } | null {
    try {
        const decoded = jwt.verify(
            token,
            ENV.AUTH_ACCESS_TOKEN_SECRET
        ) as Partial<WsTicketPayload>;
        if (decoded.typ !== "ws" || typeof decoded.sub !== "string") {
            return null;
        }
        return { sub: decoded.sub };
    } catch {
        return null;
    }
}

export const WS_TICKET_TTL_MS = TICKET_TTL_SECONDS * 1000;
