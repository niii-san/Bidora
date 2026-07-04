import { Response, Request, NextFunction } from "express";
import { MulterError } from "multer";
import { HttpError } from "../utils";
import { ErrorCodes } from "../constants";
import { ENV } from "../config";

const isDev = ENV.NODE_ENV === "development";

// Multer throws its own error type for size/count limits — translate it
// into the standard envelope
function fromMulterError(err: MulterError): HttpError {
    switch (err.code) {
        case "LIMIT_FILE_SIZE":
            return new HttpError(
                413,
                ErrorCodes.upload.tooLarge.code,
                "Uploaded file is too large",
                []
            );
        case "LIMIT_FILE_COUNT":
        case "LIMIT_UNEXPECTED_FILE":
            return new HttpError(
                400,
                ErrorCodes.upload.tooManyFiles.code,
                "Too many files uploaded",
                []
            );
        default:
            return new HttpError(
                400,
                ErrorCodes.upload.invalidFile.code,
                "File upload failed",
                []
            );
    }
}

export function errorHandlerMiddleware(
    rawErr: Error,
    req: Request,
    res: Response,
    _next: NextFunction
) {
    const err =
        rawErr instanceof MulterError ? fromMulterError(rawErr) : rawErr;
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
