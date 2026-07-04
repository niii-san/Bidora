import { pgdb, pgSchema } from "../../db";
// imported from the concrete module (not the config barrel) to avoid a
// circular import: config/index -> start-server -> app -> admin.composition
import { redisClient } from "../../config/redis-client";
import { AdminController } from "./admin.controller";
import { AdminRepository } from "./admin.repository";
import { AdminService } from "./admin.service";
import { AuthTokenStore } from "../auth/auth.token-store";

const adminRepository = new AdminRepository(pgdb, pgSchema);
const authTokenStore = new AuthTokenStore(redisClient);
const adminService = new AdminService(adminRepository, authTokenStore);
export const adminController = new AdminController(adminService);
