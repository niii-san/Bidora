import express, { Response } from "express";
import {
    errorHandlerMiddleware,
    requestContextMiddleware
} from "./middlewares";
import { notFoundHandler, HttpSuccess } from "./utils";
import cors from "cors";
import cookieParser from "cookie-parser";
import { corsOptions } from "./config";
import { PUBLIC_IMAGES_DIR } from "./lib/storage";

const app = express();

app.use(requestContextMiddleware);
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use(cors(corsOptions));

// Public uploaded images (avatars, listing photos). Filenames are random
// UUIDs so content is immutable — cache aggressively. Private files (KYC)
// live outside this directory and are only reachable via auth-gated routes.
app.use(
    "/static/images",
    express.static(PUBLIC_IMAGES_DIR, {
        immutable: true,
        maxAge: "365d",
        index: false,
        dotfiles: "deny"
    })
);

app.get("/", (req, res: Response) => {
    return res
        .status(200)
        .json(
            new HttpSuccess(
                200,
                "Welcome to the Bidora's server",
                null,
                req.meta
            )
        );
});

// Routers
import { v1Router } from "./routers";
app.use("/api/v1", v1Router);

app.use(notFoundHandler);
app.use(errorHandlerMiddleware);

export default app;
