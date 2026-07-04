import { Request, Response, NextFunction } from "express";
import { HttpError, verifyAccessToken } from "../utils";
import { ErrorCodes } from "../constants";

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
    const token: string | undefined = req.cookies?.accessToken;

    if (!token) {
        throw new HttpError(
            401,
            ErrorCodes.auth.unauthorized.code,
            "Authentication required",
            []
        );
    }

    const payload = verifyAccessToken(token);
    if (!payload) {
        throw new HttpError(
            401,
            ErrorCodes.auth.unauthorized.code,
            "Session expired or invalid",
            []
        );
    }

    req.user = {
        id: payload.sub,
        emailAddress: payload.emailAddress,
        fullName: payload.fullName
    };
    next();
}
