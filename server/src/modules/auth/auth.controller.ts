import { Request, Response } from "express";
import { asyncHandler, HttpError, HttpSuccess } from "../../utils";
import { AuthService } from "./auth.service";
import { ErrorDetail } from "../../types";
import { AppRequirements, ErrorCodes } from "../../constants";
import { ENV } from "../../config";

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

        // validation step 1: field/field values exits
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

        // validation step 2: fields matches the app requirement
        const fullNameLength = fullName.length;
        if (fullNameLength < AppRequirements.auth.fullName.length.min.value) {
            errors.push({
                field: "fullName",
                code: ErrorCodes.input.invalid.code,
                message: AppRequirements.auth.fullName.length.min.errorMessage
            });
        }
        if (fullNameLength > AppRequirements.auth.fullName.length.max.value) {
            errors.push({
                field: "fullName",
                code: ErrorCodes.input.invalid.code,
                message: AppRequirements.auth.fullName.length.max.errorMessage
            });
        }

        const passwordLength = password.length;

        if (passwordLength < AppRequirements.auth.password.length.min) {
            errors.push({
                field: "password",
                code: ErrorCodes.input.invalid.code,
                message: AppRequirements.auth.password.length.max.errorMessage
            });
        }
        if (passwordLength > AppRequirements.auth.password.length.max) {
            errors.push({
                field: "password",
                code: ErrorCodes.input.invalid.code,
                message: AppRequirements.auth.password.length.max.errorMessage
            });
        }

        if (confirmPassword != password) {
            errors.push({
                field: "confirmPassword",
                code: ErrorCodes.input.invalid.code,
                message: "Confirm password and Password didn't matched"
            });
        }

        // if not passed above throw error instantly before proceeding to next validation step
        if (errors.length > 0) {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                "Input validations failed",
                errors
            );
        }

        // TODO:Hash the password
        const hashedPassword = password;

        const user = {
            fullName: fullName.trim(),
            emailAddress: emailAddress.trim().toLowerCase(),
            phoneNumber: phoneNumber,
            password: hashedPassword
        };

        const userCreated = await this.service.singupUser(user);

        return res
            .status(201)
            .json(
                new HttpSuccess(
                    201,
                    "User created successfully",
                    userCreated,
                    req.meta
                )
            );
    });

    login = asyncHandler(async (req: Request, res: Response) => {
        const { emailAddress, password } = req.body;

        if (!emailAddress?.trim() || !password) {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                "Email address and password are required",
                [
                    {
                        field: "emailAddress",
                        code: ErrorCodes.input.invalid.code,
                        message: "Email address is required"
                    },
                    {
                        field: "password",
                        code: ErrorCodes.input.invalid.code,
                        message: "Password is required"
                    }
                ]
            );
        }

        if (
            password.length < AppRequirements.auth.password.length.min.value ||
            password.length > AppRequirements.auth.password.length.max.value
        ) {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                "Invalid credentials",
                []
            );
        }

        const serviceResponse = await this.service.loginUser({
            emailAddress: emailAddress.trim().toLowerCase(),
            password
        });

        return res
            .status(200)
            .cookie("accessToken", serviceResponse.tokens.accessToken, {
                httpOnly: true,
                secure: ENV.NODE_ENV === "production",
                sameSite: "strict"
            })
            .cookie("refreshToken", serviceResponse.tokens.refreshToken, {
                httpOnly: true,
                secure: ENV.NODE_ENV === "production",
                sameSite: "strict"
            })
            .json(
                new HttpSuccess(
                    200,
                    "User logged in successfully",
                    serviceResponse,
                    req.meta
                )
            );
    });
}
