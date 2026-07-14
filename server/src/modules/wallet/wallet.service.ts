import { v4 } from "uuid";
import { WalletRepository } from "./wallet.repository";
import {
    DbClient,
    EscrowRow,
    EscrowView,
    WalletSummary,
    WalletTransactionRow,
    WalletTransactionView
} from "./wallet.types";
import { HttpError } from "../../utils";
import { ErrorCodes } from "../../constants";
import { AuthUser } from "../../types";
import { OrdersService } from "../orders/orders.service";
import { NotificationsService } from "../notifications/notifications.service";
import { SettingsService } from "../settings/settings.service";
import { ENV } from "../../config/env";

function userNotFoundError() {
    return new HttpError(
        404,
        ErrorCodes.resource.notFound.code,
        "User not found",
        []
    );
}

export function insufficientBalanceError(available: number, needed: number) {
    const message = `Insufficient available balance — you need Rs ${needed.toLocaleString(
        "en-IN"
    )} but have Rs ${Math.max(0, available).toLocaleString("en-IN")} available`;
    return new HttpError(
        400,
        ErrorCodes.wallet.insufficientBalance.code,
        message,
        [
            {
                field: "amount",
                code: ErrorCodes.wallet.insufficientBalance.code,
                message
            }
        ]
    );
}

function toTransactionView(row: WalletTransactionRow): WalletTransactionView {
    return {
        id: row.id,
        type: row.type,
        amount: row.amount,
        balanceAfter: row.balanceAfter,
        note: row.note,
        listingId: row.listingId,
        createdAt: row.createdAt
    };
}

export class WalletService {
    constructor(
        private readonly repository: WalletRepository,
        private readonly ordersService: OrdersService,
        private readonly notifications: NotificationsService,
        private readonly settingsService: SettingsService
    ) {}

    async getWallet(userId: string, page: number, limit: number) {
        const user = await this.repository.getUserById(userId);
        if (!user) throw userNotFoundError();

        const held = await this.repository.getHeldSum(userId);
        const { rows, total } = await this.repository.listTransactions(
            userId,
            page,
            limit
        );

        const wallet: WalletSummary = {
            balance: user.balance,
            held,
            available: user.balance - held
        };
        return { wallet, transactions: rows.map(toTransactionView), total };
    }

    /**
     * Manual admin credit/debit (eSewa isn't integrated yet, and failed
     * top-ups need fixing by hand). Debits never take the available
     * balance below zero; everything lands in the ledger and audit trail.
     */
    async adjustBalance(
        actor: AuthUser,
        userId: string,
        amount: number,
        reason: string
    ): Promise<WalletSummary> {
        return this.repository.transaction(async (tx) => {
            const user = await this.repository.getUserForUpdate(userId, tx);
            if (!user) throw userNotFoundError();

            const held = await this.repository.getHeldSum(userId, tx);
            if (amount < 0 && user.balance - held < -amount) {
                throw insufficientBalanceError(
                    user.balance - held,
                    -amount
                );
            }

            const balance = user.balance + amount;
            await this.repository.setBalance(userId, balance, tx);
            await this.repository.insertTransaction(
                {
                    id: v4(),
                    userId,
                    type: amount > 0 ? "admin_credit" : "admin_debit",
                    amount: Math.abs(amount),
                    balanceAfter: balance,
                    note: reason,
                    actorId: actor.id
                },
                tx
            );
            await this.repository.insertAuditLog(
                {
                    id: v4(),
                    actorId: actor.id,
                    action: "wallet.adjust",
                    targetType: "user",
                    targetId: userId,
                    details: { amount, reason, balanceAfter: balance }
                },
                tx
            );

            return { balance, held, available: balance - held };
        });
    }

    /** Spendable balance right now (no locks) — for display contexts. */
    async quickAvailable(userId: string): Promise<number> {
        const user = await this.repository.getUserById(userId);
        if (!user) return 0;
        const held = await this.repository.getHeldSum(userId);
        return user.balance - held;
    }

    // ---- bid-engine primitives ----
    // All run inside the caller's transaction, which must already hold
    // the listing row lock; these take the user row lock second — keep
    // that order everywhere or transactions can deadlock.

    /** Spendable amount, counting the caller's own hold on this listing
     * as available (raising your own bid re-uses the locked money). */
    async availableFor(
        tx: DbClient,
        userId: string,
        listingId: string
    ): Promise<number> {
        const user = await this.repository.getUserForUpdate(userId, tx);
        if (!user) return 0;
        const held = await this.repository.getHeldSum(userId, tx);
        const own = await this.repository.getHoldByListing(listingId, tx);
        return (
            user.balance -
            held +
            (own?.userId === userId ? own.amount : 0)
        );
    }

    /** Spendable balance inside a tx (own holds count as locked). */
    async availableWithin(tx: DbClient, userId: string): Promise<number> {
        const user = await this.repository.getUserForUpdate(userId, tx);
        if (!user) return 0;
        const held = await this.repository.getHeldSum(userId, tx);
        return user.balance - held;
    }

    async assertCanCover(
        tx: DbClient,
        userId: string,
        amount: number,
        listingId: string
    ): Promise<void> {
        const available = await this.availableFor(tx, userId, listingId);
        if (available < amount) {
            throw insufficientBalanceError(available, amount);
        }
    }

    /** Locks the leader's max on a listing — replaces any previous
     * leader's hold (their money is released by the same row swap). */
    async setLeaderHold(
        tx: DbClient,
        listingId: string,
        userId: string,
        amount: number
    ): Promise<void> {
        await this.repository.upsertHold(
            { id: v4(), listingId, userId, amount },
            tx
        );
    }

    async releaseHold(tx: DbClient, listingId: string): Promise<void> {
        await this.repository.deleteHoldByListing(listingId, tx);
    }

    /** Auction sold: captures the final price from the winner's hold
     * into a platform escrow and opens the buyer↔seller order, all in the
     * caller's tx. Returns the new order id for the seller's "sold"
     * notification. */
    async captureSale(
        tx: DbClient,
        sale: {
            listingId: string;
            buyerId: string;
            sellerId: string;
            amount: number;
        }
    ): Promise<{ orderId: string }> {
        const buyer = await this.repository.getUserForUpdate(
            sale.buyerId,
            tx
        );
        if (!buyer) throw userNotFoundError();

        await this.repository.deleteHoldByListing(sale.listingId, tx);
        const balance = buyer.balance - sale.amount;
        await this.repository.setBalance(sale.buyerId, balance, tx);
        await this.repository.insertTransaction(
            {
                id: v4(),
                userId: sale.buyerId,
                type: "bid_capture",
                amount: sale.amount,
                balanceAfter: balance,
                note: "Auction won — payment held in escrow",
                listingId: sale.listingId
            },
            tx
        );

        const escrowId = v4();
        await this.repository.insertEscrow(
            {
                id: escrowId,
                listingId: sale.listingId,
                buyerId: sale.buyerId,
                sellerId: sale.sellerId,
                amount: sale.amount
            },
            tx
        );

        // atomic with the escrow so a closed sale always has its order
        const orderId = await this.ordersService.createForSale(tx, {
            listingId: sale.listingId,
            buyerId: sale.buyerId,
            sellerId: sale.sellerId,
            escrowId,
            amount: sale.amount
        });
        return { orderId };
    }

    // ---- escrow administration ----

    async listEscrows(
        status: EscrowRow["status"] | undefined,
        page: number,
        limit: number
    ): Promise<{ escrows: EscrowView[]; total: number }> {
        const { rows, total } = await this.repository.listEscrows(
            status,
            page,
            limit
        );
        return {
            escrows: rows.map((row) => ({
                id: row.escrow.id,
                amount: row.escrow.amount,
                status: row.escrow.status,
                listing: {
                    id: row.escrow.listingId,
                    title: row.listingTitle
                },
                buyer: {
                    id: row.escrow.buyerId,
                    fullName: row.buyerName,
                    emailAddress: row.buyerEmail
                },
                seller: {
                    id: row.escrow.sellerId,
                    fullName: row.sellerName,
                    emailAddress: row.sellerEmail
                },
                resolvedAt: row.escrow.resolvedAt,
                createdAt: row.escrow.createdAt
            })),
            total
        };
    }

    /** Admin decision: release the escrow to the seller (delivered) or
     * refund the buyer (deal fell through). Audited. */
    async resolveEscrow(
        actor: AuthUser,
        escrowId: string,
        decision: "released" | "refunded"
    ): Promise<void> {
        // platform cut, only on a release (refunds return the full amount)
        const feePercent =
            decision === "released"
                ? (await this.settingsService.getSettings()).platformFeePercent
                : 0;

        const notify = await this.repository.transaction(async (tx) => {
            const escrow = await this.repository.getEscrowForUpdate(
                escrowId,
                tx
            );
            if (!escrow) {
                throw new HttpError(
                    404,
                    ErrorCodes.resource.notFound.code,
                    "Escrow not found",
                    []
                );
            }
            if (escrow.status !== "held") {
                throw new HttpError(
                    409,
                    ErrorCodes.resource.alreadyExists.code,
                    `This escrow was already ${escrow.status}`,
                    []
                );
            }

            const recipientId =
                decision === "released" ? escrow.sellerId : escrow.buyerId;
            const recipient = await this.repository.getUserForUpdate(
                recipientId,
                tx
            );
            if (!recipient) throw userNotFoundError();

            // Resolve the treasury (locked after the recipient — consistent
            // order avoids deadlock). If it's missing or is the recipient,
            // waive the fee so the ledger stays balanced.
            let fee = Math.floor((escrow.amount * feePercent) / 100);
            let treasury = null;
            if (fee > 0) {
                const t = await this.repository.getUserByEmailForUpdate(
                    ENV.ADMIN_EMAIL,
                    tx
                );
                if (t && t.id !== recipientId) treasury = t;
                else fee = 0;
            }

            const netToRecipient = escrow.amount - fee;
            const balance = recipient.balance + netToRecipient;
            await this.repository.setBalance(recipientId, balance, tx);
            await this.repository.insertTransaction(
                {
                    id: v4(),
                    userId: recipientId,
                    type:
                        decision === "released"
                            ? "escrow_release"
                            : "escrow_refund",
                    amount: netToRecipient,
                    balanceAfter: balance,
                    note:
                        decision === "released"
                            ? fee > 0
                                ? `Sale settled — escrow released (net of ${feePercent}% platform fee)`
                                : "Sale settled — escrow released"
                            : "Sale refunded from escrow",
                    listingId: escrow.listingId,
                    actorId: actor.id
                },
                tx
            );

            // credit the platform's cut to the treasury account
            if (treasury && fee > 0) {
                const treasuryBalance = treasury.balance + fee;
                await this.repository.setBalance(
                    treasury.id,
                    treasuryBalance,
                    tx
                );
                await this.repository.insertTransaction(
                    {
                        id: v4(),
                        userId: treasury.id,
                        type: "platform_fee",
                        amount: fee,
                        balanceAfter: treasuryBalance,
                        note: `Platform fee (${feePercent}%)`,
                        listingId: escrow.listingId,
                        actorId: actor.id
                    },
                    tx
                );
            }
            await this.repository.resolveEscrow(
                escrowId,
                decision,
                actor.id,
                tx
            );
            // reflect the decision onto the order in the same tx
            const order = await this.ordersService.applyEscrowDecision(
                tx,
                escrowId,
                decision
            );
            await this.repository.insertAuditLog(
                {
                    id: v4(),
                    actorId: actor.id,
                    action:
                        decision === "released"
                            ? "escrow.release"
                            : "escrow.refund",
                    targetType: "escrow",
                    targetId: escrowId,
                    details: {
                        listingId: escrow.listingId,
                        amount: escrow.amount,
                        recipientId
                    }
                },
                tx
            );

            return {
                orderId: order?.id ?? null,
                buyerId: escrow.buyerId,
                sellerId: escrow.sellerId,
                amount: escrow.amount
            };
        });

        // notify the parties of the payment outcome, post-commit
        const amountText = `Rs ${notify.amount.toLocaleString("en-IN")}`;
        const url = notify.orderId ? `/orders/${notify.orderId}` : "/orders";
        if (decision === "released") {
            await this.notifications.dispatch({
                userId: notify.sellerId,
                type: "payment_status_changed",
                title: "Payment released to your wallet",
                body: `The sale settled — ${amountText} has been released to your wallet.`,
                data: { orderId: notify.orderId ?? undefined, url },
                ctaLabel: "View order"
            });
            await this.notifications.dispatch({
                userId: notify.buyerId,
                type: "payment_status_changed",
                title: "Your order is complete",
                body: `Your order is now complete. You can leave a review for the seller.`,
                data: { orderId: notify.orderId ?? undefined, url },
                ctaLabel: "Leave a review"
            });
        } else {
            await this.notifications.dispatch({
                userId: notify.buyerId,
                type: "payment_status_changed",
                title: "You've been refunded",
                body: `${amountText} has been refunded to your wallet.`,
                data: { orderId: notify.orderId ?? undefined, url },
                ctaLabel: "View order"
            });
        }
    }
}
