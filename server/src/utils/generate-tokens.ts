import jwt, { SignOptions } from "jsonwebtoken";
import { ENV } from "../config";

export function generateAccessToken(
    userId: string,
    emailAddress: string,
    fullName: string
) {
    const token = jwt.sign(
        {
            userId,
            emailAddress,
            fullName
        },
        ENV.AUTH_ACCESS_TOKEN_SECRET,
        {
            expiresIn: ENV.AUTH_ACCESS_TOKEN_EXPIRY as SignOptions["expiresIn"]
        }
    );
    return token;
}

export function generateRefreshToken(
    userId: string,
    emailAddress: string,
    fullName: string
) {
    const token = jwt.sign(
        {
            userId,
            emailAddress,
            fullName
        },
        ENV.AUTH_REFRESH_TOKEN_SECRET,
        {
            expiresIn: ENV.AUTH_REFRESH_TOKEN_EXPIRY as SignOptions["expiresIn"]
        }
    );
    return token;
}
