import { Request, Response, NextFunction } from "express";
import { HttpError, verifyAccessToken } from "../utils";
import { ErrorCodes } from "../constants";
import { isUserSuspended } from "../lib/suspension";
import { recordUserActivity } from "../lib/activity";

export async function requireAuth(
    req: Request,
    _res: Response,
    next: NextFunction
) {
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

    // Fast Redis check so a suspension applies immediately instead of when
    // the access token expires
    if (await isUserSuspended(payload.sub)) {
        throw new HttpError(
            403,
            ErrorCodes.auth.accountSuspended.code,
            "Your account has been suspended",
            []
        );
    }

    req.user = {
        id: payload.sub,
        emailAddress: payload.emailAddress,
        fullName: payload.fullName,
        role: payload.role
    };
    void recordUserActivity(payload.sub); // DAU/WAU, fire-and-forget
    next();
}

/**
 * Like requireAuth but never rejects: sets req.user when a valid,
 * non-suspended session is present, otherwise continues anonymously.
 * For public routes that show extra data to owners/staff.
 */
export async function optionalAuth(
    req: Request,
    _res: Response,
    next: NextFunction
) {
    const token: string | undefined = req.cookies?.accessToken;
    if (token) {
        const payload = verifyAccessToken(token);
        if (payload && !(await isUserSuspended(payload.sub))) {
            req.user = {
                id: payload.sub,
                emailAddress: payload.emailAddress,
                fullName: payload.fullName,
                role: payload.role
            };
        }
    }
    next();
}
