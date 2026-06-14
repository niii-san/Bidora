import { Response, Request, NextFunction } from "express";
import { HttpError } from "../utils";
import { ENV } from "../config";

const isDev = ENV.NODE_ENV === "development";

export function errorHandlerMiddleware(
    err: any,
    req: Request,
    res: Response,
    _next: NextFunction
) {
    const isHttpErrorInstance = err instanceof HttpError;
    const statusCode = isHttpErrorInstance ? err.statusCode : 500;

    let error = isHttpErrorInstance
        ? err
        : {
              success: false,
              statusCode: statusCode,
              errorCode: "INTERNAL_SERVER_ERROR",
              errors: [],
              message:
                  "Something went wrong, Please try again or contact official support",
              meta: req.meta
          };

    return res.status(statusCode).json({
        ...error,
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
