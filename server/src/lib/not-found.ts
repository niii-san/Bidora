import { Request, Response } from "express";
import { HttpError } from "./utils/http";
import { asyncHandler } from "./utils/async-handler";

export const notFoundHandler = asyncHandler((req: Request, _res: Response) => {
    throw new HttpError(
        404,
        "NOT_FOUND",
        [],
        `The requested resource ${req.method} ${req.path} was not found`,
        req.meta
    );
});
