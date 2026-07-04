import { Router } from "express";
import { authRouter } from "../modules/auth";
import { adminRouter } from "../modules/admin";
import { usersRouter } from "../modules/users";

export const v1Router = Router();

v1Router.use("/auth", authRouter);
v1Router.use("/admin", adminRouter);
v1Router.use("/users", usersRouter);
