import express, { Response } from "express";
import {
    errorHandlerMiddleware,
    requestContextMiddleware
} from "./middlewares";
import { notFoundHandler, HttpSuccess } from "./utils";
import cors from "cors";
import cookieParser from "cookie-parser";
import { corsOptions } from "./config";

const app = express();

app.use(requestContextMiddleware);
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use(cors(corsOptions));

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
