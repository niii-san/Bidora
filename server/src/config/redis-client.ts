import Redis from "ioredis";

export const redisClient = new Redis({
    lazyConnect: true
});

redisClient.on("connect", () => {
    console.log("Redis Client initiated connection...");
});

redisClient.on("ready", () => {
    console.log("Redis Server is ready to accept commands.");
});

redisClient.on("error", (err) => {
    console.error("Redis Client connection error:", err);
});

export const connectRedisClient = async () => {
    await redisClient.connect();
};

export type RedisClient = typeof redisClient;
