import { pgdb, pgSchema } from "../../db";
// imported from the concrete module (not the config barrel) to avoid a
// circular import: config/index -> start-server -> app -> auth.composition
import { redisClient } from "../../config/redis-client";
import { AuthController } from "./auth.controller";
import { AuthRepository } from "./auth.repository";
import { AuthService } from "./auth.service";
import { AuthTokenStore } from "./auth.token-store";
import { notificationsService } from "../notifications/notifications.composition";

const authRepository = new AuthRepository(pgdb, pgSchema);
const authTokenStore = new AuthTokenStore(redisClient);
const authService = new AuthService(
    authRepository,
    authTokenStore,
    notificationsService
);
export const authController = new AuthController(authService);
