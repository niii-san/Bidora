import { Request, Response, NextFunction } from "express";
import { HttpError } from "../utils";
import { ErrorCodes } from "../constants";
import { UserRole } from "../types";

/**
 * Role gate — must run after `requireAuth`. The role comes from the verified
 * access token (15m lifetime); role changes and suspensions revoke every
 * session so a stale claim can't outlive the token.
 */
export function requireRole(...roles: UserRole[]) {
    return (req: Request, _res: Response, next: NextFunction) => {
        if (!req.user) {
            throw new HttpError(
                401,
                ErrorCodes.auth.unauthorized.code,
                "Authentication required",
                []
            );
        }

        if (!roles.includes(req.user.role)) {
            throw new HttpError(
                403,
                ErrorCodes.auth.forbidden.code,
                "You do not have permission to perform this action",
                []
            );
        }

        next();
    };
}
