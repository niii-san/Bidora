import jwt, { SignOptions } from "jsonwebtoken";
import { ENV } from "../config";
import { UserRole } from "../types";

export interface AccessTokenPayload {
    sub: string;
    emailAddress: string;
    fullName: string;
    role: UserRole;
}

export interface RefreshTokenPayload {
    sub: string;
    jti: string;
}

export function generateAccessToken(payload: AccessTokenPayload) {
    return jwt.sign(payload, ENV.AUTH_ACCESS_TOKEN_SECRET, {
        expiresIn: ENV.AUTH_ACCESS_TOKEN_EXPIRY as SignOptions["expiresIn"]
    });
}

export function generateRefreshToken(userId: string, jti: string) {
    return jwt.sign({ sub: userId }, ENV.AUTH_REFRESH_TOKEN_SECRET, {
        expiresIn: ENV.AUTH_REFRESH_TOKEN_EXPIRY as SignOptions["expiresIn"],
        jwtid: jti
    });
}

export function verifyAccessToken(
    token: string
): (AccessTokenPayload & { exp: number }) | null {
    try {
        return jwt.verify(token, ENV.AUTH_ACCESS_TOKEN_SECRET) as
            | AccessTokenPayload & { exp: number };
    } catch {
        return null;
    }
}

export function verifyRefreshToken(
    token: string
): (RefreshTokenPayload & { exp: number }) | null {
    try {
        return jwt.verify(token, ENV.AUTH_REFRESH_TOKEN_SECRET) as
            | RefreshTokenPayload & { exp: number };
    } catch {
        return null;
    }
}

// Remaining lifetime of a signed token in whole seconds (0 if expired/invalid)
export function getTokenRemainingSeconds(token: string): number {
    const decoded = jwt.decode(token) as { exp?: number } | null;
    if (!decoded?.exp) return 0;
    return Math.max(0, Math.floor(decoded.exp - Date.now() / 1000));
}
