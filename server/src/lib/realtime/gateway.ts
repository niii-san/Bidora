import { Server as HttpServer } from "http";
import { Server } from "socket.io";
import { createAdapter } from "@socket.io/redis-adapter";
import { redisClient } from "../../config/redis-client";
import { ENV } from "../../config/env";
import { verifyWsTicket } from "./ticket";
import { readLeaderboard } from "./leaderboard-store";
import {
    AuctionBidTick,
    AuctionEndedPayload,
    AuctionUpdatePayload
} from "./events";

const AUCTION_PREFIX = "auction:";
const SNAPSHOT_TOP_N = 20;

const roomFor = (listingId: string) => `${AUCTION_PREFIX}${listingId}`;
const userRoom = (userId: string) => `user:${userId}`;

let io: Server | null = null;

/**
 * Attaches the Socket.IO gateway to the HTTP server. One room per auction
 * carries public broadcasts (price, masked leaderboard, ticker, live viewer
 * count); a ticket-authenticated socket also joins a private user room for
 * personal pushes (outbid / won). The Redis adapter makes every broadcast
 * fan out across instances.
 */
export function initRealtime(httpServer: HttpServer): Server {
    const pubClient = redisClient;
    const subClient = redisClient.duplicate();
    // dedicated subscriber connection (ignore "already connecting")
    subClient.connect().catch(() => {});

    io = new Server(httpServer, {
        cors: { origin: ENV.ALLOWED_ORIGINS, credentials: true },
        serveClient: false
    });
    io.adapter(createAdapter(pubClient, subClient));

    // optional auth: a valid ticket identifies the user; no ticket is fine
    // (anonymous viewers still get the public room broadcasts)
    io.use((socket, next) => {
        const ticket = socket.handshake.auth?.ticket;
        if (typeof ticket === "string" && ticket) {
            const payload = verifyWsTicket(ticket);
            if (payload) socket.data.userId = payload.sub;
        }
        next();
    });

    io.on("connection", (socket) => {
        const userId = socket.data.userId as string | undefined;
        if (userId) socket.join(userRoom(userId));

        socket.on("auction:join", async (listingId: unknown) => {
            if (typeof listingId !== "string" || !listingId) return;
            const room = roomFor(listingId);
            await socket.join(room);

            const [leaderboard, viewers] = await Promise.all([
                readLeaderboard(listingId, SNAPSHOT_TOP_N),
                countViewers(room)
            ]);
            socket.emit("auction:snapshot", {
                listingId,
                leaderboard,
                viewers,
                serverNow: Date.now()
            });
            io?.to(room).emit("auction:viewers", { listingId, count: viewers });
        });

        socket.on("auction:leave", async (listingId: unknown) => {
            if (typeof listingId !== "string" || !listingId) return;
            const room = roomFor(listingId);
            await socket.leave(room);
            await emitViewerCount(listingId);
        });

        // fires while the socket still belongs to its rooms — recompute the
        // count once it has actually left
        socket.on("disconnecting", () => {
            const rooms = [...socket.rooms].filter((room) =>
                room.startsWith(AUCTION_PREFIX)
            );
            setImmediate(() => {
                for (const room of rooms) {
                    void emitViewerCount(room.slice(AUCTION_PREFIX.length));
                }
            });
        });
    });

    return io;
}

async function countViewers(room: string): Promise<number> {
    if (!io) return 0;
    const sockets = await io.in(room).fetchSockets();
    return sockets.length;
}

async function emitViewerCount(listingId: string): Promise<void> {
    if (!io) return;
    const room = roomFor(listingId);
    const count = await countViewers(room);
    io.to(room).emit("auction:viewers", { listingId, count });
}

/** Broadcast/push surface used by the bids service and the scheduler. */
export const realtime = {
    emitAuctionUpdate(payload: AuctionUpdatePayload) {
        io?.to(roomFor(payload.listingId)).emit("auction:update", payload);
    },
    emitBidTick(tick: AuctionBidTick) {
        io?.to(roomFor(tick.listingId)).emit("auction:bid", tick);
    },
    emitAuctionEnded(payload: AuctionEndedPayload) {
        io?.to(roomFor(payload.listingId)).emit("auction:ended", payload);
    },
    notifyUser(userId: string, event: string, data: unknown) {
        io?.to(userRoom(userId)).emit(event, data);
    }
};

export type RealtimeGateway = typeof realtime;
export function getSocketServer(): Server | null {
    return io;
}
