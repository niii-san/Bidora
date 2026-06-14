import express, { Response } from "express";
import {
    errorHandlerMiddleware,
    requestContextMiddleware
} from "./middlewares";
import { notFoundHandler, HttpSuccess, HttpError } from "./utils";

const app = express();

app.use(requestContextMiddleware);
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true }));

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

app.use(notFoundHandler);
app.use(errorHandlerMiddleware);

export default app;
