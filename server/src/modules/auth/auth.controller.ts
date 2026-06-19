import { Request, Response } from "express";
import { asyncHandler, HttpSuccess } from "../../utils";
import { AuthService } from "./auth.service";

export class AuthController {
    constructor(private service: AuthService) {}

    signup = asyncHandler(async (req: Request, res: Response) => {
        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "User created successfully, TEST",
                    {},
                    req.meta
                )
            );
    });

    login = asyncHandler(async (req: Request, res: Response) => {});
}
