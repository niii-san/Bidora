import { v4 } from "uuid";
import { WalletRepository } from "./wallet.repository";
import {
    WalletSummary,
    WalletTransactionRow,
    WalletTransactionView
} from "./wallet.types";
import { HttpError } from "../../utils";
import { ErrorCodes } from "../../constants";
import { AuthUser } from "../../types";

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
    constructor(private readonly repository: WalletRepository) {}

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
}
