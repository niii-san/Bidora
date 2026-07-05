export const ErrorCodes = {
    auth: {
        forbidden: {
            code: "#auth.forbidden",
            statusCode: 403
        },
        unauthorized: {
            code: "#auth.unauthorized",
            statusCode: 401
        },
        accountLocked: {
            code: "#auth.accountLocked",
            statusCode: 429
        },
        accountSuspended: {
            code: "#auth.accountSuspended",
            statusCode: 403
        }
    },
    input: {
        invalid: {
            code: "#input.invalid",
            statusCode: 400
        }
    },
    upload: {
        invalidFile: {
            code: "#upload.invalidFile",
            statusCode: 400
        },
        tooLarge: {
            code: "#upload.tooLarge",
            statusCode: 413
        },
        tooManyFiles: {
            code: "#upload.tooManyFiles",
            statusCode: 400
        }
    },
    wallet: {
        insufficientBalance: {
            code: "#wallet.insufficientBalance",
            statusCode: 400
        }
    },
    resource: {
        notFound: {
            code: "#resource.notFound",
            statusCode: 404
        },
        alreadyExists: {
            code: "#resource.alreadyExists",
            statusCode: 409
        }
    },
    server: {
        internalError: {
            code: "#server.internalError",
            statusCode: 500
        }
    }
};
