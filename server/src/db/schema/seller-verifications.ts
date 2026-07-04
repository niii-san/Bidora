import { pgTable, pgEnum } from "drizzle-orm/pg-core";
import { usersTable } from "./users";

export const kycDocumentTypeEnum = pgEnum("kyc_document_type", [
    "citizenship",
    "passport",
    "driver_license",
    "national_id"
]);

export const verificationStatusEnum = pgEnum("verification_status", [
    "pending",
    "approved",
    "rejected"
]);

export const sellerVerificationsTable = pgTable(
    "seller_verifications",
    (t) => ({
        id: t.varchar().primaryKey().notNull(),
        userId: t
            .varchar("user_id")
            .notNull()
            .references(() => usersTable.id, { onDelete: "cascade" }),
        documentType: kycDocumentTypeEnum("document_type").notNull(),
        // filename inside the private KYC storage dir — never publicly served
        documentPath: t.varchar("document_path").notNull(),
        status: verificationStatusEnum("status").default("pending").notNull(),
        rejectionReason: t.varchar("rejection_reason", { length: 500 }),
        reviewedBy: t.varchar("reviewed_by"),
        reviewedAt: t.timestamp("reviewed_at"),
        createdAt: t.timestamp("created_at").defaultNow().notNull(),
        updatedAt: t.timestamp("updated_at").defaultNow().notNull()
    })
);
