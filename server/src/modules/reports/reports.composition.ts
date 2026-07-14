import { pgdb, pgSchema } from "../../db";
import { ReportsController } from "./reports.controller";
import { ReportsRepository } from "./reports.repository";
import { ReportsService } from "./reports.service";
import { listingsRepository } from "../listings/listings.composition";
import { notificationsService } from "../notifications/notifications.composition";

export const reportsRepository = new ReportsRepository(pgdb, pgSchema);
export const reportsService = new ReportsService(
    reportsRepository,
    listingsRepository,
    notificationsService
);
export const reportsController = new ReportsController(reportsService);
