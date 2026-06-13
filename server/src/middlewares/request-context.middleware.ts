import { Request, Response, NextFunction } from "express";
import { randomUUID } from "node:crypto";

export function requestContextMiddleware(
    req: Request,
    _res: Response,
    next: NextFunction
) {
    const version = req.path.match(/\/(v\d+)\//)?.[1] ?? "v1";

    req.meta = {
        requestId: randomUUID(),
        timestamp: new Date().toISOString(),
        version
    };
    next();
}
