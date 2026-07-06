import { Request, Response } from "express";
import { asyncHandler, HttpSuccess } from "../../utils";
import { signWsTicket, WS_TICKET_TTL_MS } from "../../lib/realtime";

export class RealtimeController {
    // Mints a short-lived ticket the browser presents on the WebSocket
    // handshake. Auth is enforced by requireAuth on the route.
    issueTicket = asyncHandler(async (req: Request, res: Response) => {
        const ticket = signWsTicket(req.user!.id);
        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "Realtime ticket issued",
                    { ticket, expiresInMs: WS_TICKET_TTL_MS },
                    req.meta
                )
            );
    });
}
