import { pgdb, pgSchema } from "../../db";
import { AuthController } from "./auth.controller";
import { AuthRepository } from "./auth.repository";
import { AuthService } from "./auth.service";

const authRepository = new AuthRepository(pgdb, pgSchema);
const authService = new AuthService(authRepository);
export const authController = new AuthController(authService);
