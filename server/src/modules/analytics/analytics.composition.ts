import { pgdb, pgSchema } from "../../db";
import { AnalyticsController } from "./analytics.controller";
import { AnalyticsRepository } from "./analytics.repository";
import { AnalyticsService } from "./analytics.service";

export const analyticsRepository = new AnalyticsRepository(pgdb, pgSchema);
export const analyticsService = new AnalyticsService(analyticsRepository);
export const analyticsController = new AnalyticsController(analyticsService);
