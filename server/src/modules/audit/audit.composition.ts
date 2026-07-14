import { pgdb, pgSchema } from "../../db";
import { AuditController } from "./audit.controller";
import { AuditRepository } from "./audit.repository";
import { AuditService } from "./audit.service";

export const auditRepository = new AuditRepository(pgdb, pgSchema);
export const auditService = new AuditService(auditRepository);
export const auditController = new AuditController(auditService);
