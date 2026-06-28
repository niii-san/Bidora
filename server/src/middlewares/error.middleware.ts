import { Response, Request, NextFunction } from "express";
import { HttpError } from "../utils";
import { ENV } from "../config";
import { ErrorCodes } from "../constants";

const isDev = ENV.NODE_ENV === "development";

export function errorHandlerMiddleware(
    err: any,
    req: Request,
    res: Response,
    _next: NextFunction
) {
    const isHttpErrorInstance = err instanceof HttpError;
    const statusCode = isHttpErrorInstance ? err.statusCode : 500;

    const body = isHttpErrorInstance
        ? {
              success: false,
              statusCode: err.statusCode,
              errorCode: err.errorCode,
              errors: err.errors ?? [],
              message: err.message,
              meta: req.meta
          }
        : {
              success: false,
              statusCode: 500,
              errorCode: "INTERNAL_SERVER_ERROR",
              errors: [],
              message:
                  "Something went wrong, Please try again or contact official support",
              meta: req.meta
          };

    return res.status(statusCode).json({
        ...body,
        ...(isDev && {
            stack: err.stack,
            context: {
                method: req.method,
                path: req.path,
                body: req.body,
                params: req.params,
                query: req.query
            }
        })
    });
}
