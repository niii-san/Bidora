import { Request, Response } from "express";
import {
    asyncHandler,
    getTokenRemainingSeconds,
    HttpError,
    HttpSuccess
} from "../../utils";
import { AuthService, AuthTokens } from "./auth.service";
import { ErrorDetail } from "../../types";
import { AppRequirements, ErrorCodes } from "../../constants";
import { ENV } from "../../config";

const COOKIE_BASE = {
    httpOnly: true,
    secure: ENV.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/"
};

function setAuthCookies(res: Response, tokens: AuthTokens) {
    res.cookie("accessToken", tokens.accessToken, {
        ...COOKIE_BASE,
        maxAge: getTokenRemainingSeconds(tokens.accessToken) * 1000
    });
    res.cookie("refreshToken", tokens.refreshToken, {
        ...COOKIE_BASE,
        maxAge: getTokenRemainingSeconds(tokens.refreshToken) * 1000
    });
}

function clearAuthCookies(res: Response) {
    res.clearCookie("accessToken", COOKIE_BASE);
    res.clearCookie("refreshToken", COOKIE_BASE);
}

export class AuthController {
    constructor(private service: AuthService) {}

    signup = asyncHandler(async (req: Request, res: Response) => {
        const {
            fullName,
            phoneNumber,
            emailAddress,
            password,
            confirmPassword
        } = req.body;

        const errors: ErrorDetail[] = [];

        // validation step 1: field/field values exist
        if (!fullName?.trim())
            errors.push({
                field: "fullName",
                code: ErrorCodes.input.invalid.code,
                message: "fullName is required"
            });

        if (!phoneNumber?.trim())
            errors.push({
                field: "phoneNumber",
                code: ErrorCodes.input.invalid.code,
                message: "phoneNumber is required"
            });

        if (!emailAddress?.trim())
            errors.push({
                field: "emailAddress",
                code: ErrorCodes.input.invalid.code,
                message: "emailAddress is required"
            });

        if (!password)
            errors.push({
                field: "password",
                code: ErrorCodes.input.invalid.code,
                message: "password is required"
            });

        if (!confirmPassword)
            errors.push({
                field: "confirmPassword",
                code: ErrorCodes.input.invalid.code,
                message: "confirmPassword is required"
            });

        // if not passed above throw error instantly before proceeding to next validation step
        if (errors.length > 0) {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                "Input validations failed",
                errors
            );
        }

        // validation step 2: fields match the app requirements
        const requirements = AppRequirements.auth;
        const trimmedFullName = fullName.trim();
        const trimmedEmailAddress = emailAddress.trim().toLowerCase();
        const trimmedPhoneNumber = phoneNumber.trim();

        if (trimmedFullName.length < requirements.fullName.length.min.value) {
            errors.push({
                field: "fullName",
                code: ErrorCodes.input.invalid.code,
                message: requirements.fullName.length.min.errorMessage
            });
        }
        if (trimmedFullName.length > requirements.fullName.length.max.value) {
            errors.push({
                field: "fullName",
                code: ErrorCodes.input.invalid.code,
                message: requirements.fullName.length.max.errorMessage
            });
        }

        if (
            trimmedEmailAddress.length >
                requirements.emailAddress.length.max.value ||
            !requirements.emailAddress.pattern.value.test(trimmedEmailAddress)
        ) {
            errors.push({
                field: "emailAddress",
                code: ErrorCodes.input.invalid.code,
                message: requirements.emailAddress.pattern.errorMessage
            });
        }

        if (!requirements.phoneNumber.pattern.value.test(trimmedPhoneNumber)) {
            errors.push({
                field: "phoneNumber",
                code: ErrorCodes.input.invalid.code,
                message: requirements.phoneNumber.pattern.errorMessage
            });
        }

        if (password.length < requirements.password.length.min.value) {
            errors.push({
                field: "password",
                code: ErrorCodes.input.invalid.code,
                message: requirements.password.length.min.errorMessage
            });
        }
        if (password.length > requirements.password.length.max.value) {
            errors.push({
                field: "password",
                code: ErrorCodes.input.invalid.code,
                message: requirements.password.length.max.errorMessage
            });
        }

        if (confirmPassword !== password) {
            errors.push({
                field: "confirmPassword",
                code: ErrorCodes.input.invalid.code,
                message: "Confirm password and Password didn't match"
            });
        }

        if (errors.length > 0) {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                "Input validations failed",
                errors
            );
        }

        const serviceResponse = await this.service.signupUser({
            fullName: trimmedFullName,
            emailAddress: trimmedEmailAddress,
            phoneNumber: trimmedPhoneNumber,
            password
        });

        setAuthCookies(res, serviceResponse.tokens);

        return res
            .status(201)
            .json(
                new HttpSuccess(
                    201,
                    "User created successfully",
                    { user: serviceResponse.user },
                    req.meta
                )
            );
    });

    login = asyncHandler(async (req: Request, res: Response) => {
        const { emailAddress, password } = req.body;

        const errors: ErrorDetail[] = [];
        if (!emailAddress?.trim())
            errors.push({
                field: "emailAddress",
                code: ErrorCodes.input.invalid.code,
                message: "Email address is required"
            });
        if (!password)
            errors.push({
                field: "password",
                code: ErrorCodes.input.invalid.code,
                message: "Password is required"
            });

        if (errors.length > 0) {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                "Email address and password are required",
                errors
            );
        }

        const serviceResponse = await this.service.loginUser({
            emailAddress: emailAddress.trim().toLowerCase(),
            password
        });

        setAuthCookies(res, serviceResponse.tokens);

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "User logged in successfully",
                    { user: serviceResponse.user },
                    req.meta
                )
            );
    });

    refresh = asyncHandler(async (req: Request, res: Response) => {
        const refreshToken: string | undefined = req.cookies?.refreshToken;

        if (!refreshToken) {
            throw new HttpError(
                401,
                ErrorCodes.auth.unauthorized.code,
                "Authentication required",
                []
            );
        }

        try {
            const serviceResponse =
                await this.service.refreshUserTokens(refreshToken);
            setAuthCookies(res, serviceResponse.tokens);

            return res
                .status(200)
                .json(
                    new HttpSuccess(
                        200,
                        "Session refreshed successfully",
                        { user: serviceResponse.user },
                        req.meta
                    )
                );
        } catch (error) {
            clearAuthCookies(res);
            throw error;
        }
    });

    logout = asyncHandler(async (req: Request, res: Response) => {
        await this.service.logoutUser(req.cookies?.refreshToken);
        clearAuthCookies(res);

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "User logged out successfully",
                    null,
                    req.meta
                )
            );
    });

    me = asyncHandler(async (req: Request, res: Response) => {
        // req.user is guaranteed by requireAuth on this route
        const user = await this.service.getMe(req.user!.id);

        return res
            .status(200)
            .json(new HttpSuccess(200, "Current user", { user }, req.meta));
    });
}
