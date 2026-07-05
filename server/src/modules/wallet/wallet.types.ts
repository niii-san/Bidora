import { DrizzleDB, pgSchema } from "../../db";

export type WalletTransactionRow =
    typeof pgSchema.walletTransactionsTable.$inferSelect;
export type WalletHoldRow = typeof pgSchema.walletHoldsTable.$inferSelect;
export type EscrowRow = typeof pgSchema.escrowsTable.$inferSelect;

/** A drizzle handle that works inside or outside a transaction. */
export type DbClient =
    | DrizzleDB
    | Parameters<Parameters<DrizzleDB["transaction"]>[0]>[0];

export type WalletTransactionType = WalletTransactionRow["type"];

/** The owner's view of their wallet. */
export interface WalletSummary {
    balance: number;
    /** locked while leading auctions */
    held: number;
    available: number;
}

export interface WalletTransactionView {
    id: string;
    type: WalletTransactionType;
    amount: number;
    balanceAfter: number;
    note: string | null;
    listingId: string | null;
    createdAt: Date;
}

export interface EscrowView {
    id: string;
    amount: number;
    status: EscrowRow["status"];
    listing: { id: string; title: string };
    buyer: { id: string; fullName: string; emailAddress: string };
    seller: { id: string; fullName: string; emailAddress: string };
    resolvedAt: Date | null;
    createdAt: Date;
}
