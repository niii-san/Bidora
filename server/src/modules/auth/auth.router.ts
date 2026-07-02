import { Router } from "express";
import { authController } from "./auth.composition";

export const authRouter = Router();

authRouter.post("/signup", authController.signup);
authRouter.post("/login", authController.login);
