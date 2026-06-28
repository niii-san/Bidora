import { Meta, Pagination, ErrorDetail } from "../types";

export class HttpSuccess<T = unknown> {
    success = true;
    statusCode: number;
    message: string;
    data: T;
    meta: Meta;
    pagination?: Pagination;

    constructor(
        statusCode: number,
        message: string,
        data: T,
        meta: Meta,
        pagination?: Pagination
    ) {
        this.statusCode = statusCode;
        this.message = message;
        this.data = data;
        this.meta = meta;
        if (pagination) this.pagination = pagination;
    }
    toJSON() {
        return {
            success: this.success,
            statusCode: this.statusCode,
            message: this.message,
            data: this.data,
            ...(this.pagination && { pagination: this.pagination }),
            meta: this.meta
        };
    }
}

export class HttpError extends Error {
    success = false;
    statusCode: number;
    errorCode: string;
    errors: ErrorDetail[];
    message: string;

    constructor(
        statusCode: number,
        errorCode: string,
        message: string,
        errors: ErrorDetail[]
    ) {
        super(message);
        this.statusCode = statusCode;
        this.errorCode = errorCode;
        this.message = message;
        this.errors = errors;
    }

    toJSON() {
        return {
            success: this.success,
            statusCode: this.statusCode,
            errorCode: this.errorCode,
            message: this.message,
            errors: this.errors
        };
    }
}
