import { Router } from "express";
import { authRouter } from "../modules/auth";

export const v1Router = Router();

v1Router.use("/auth", authRouter);
