import "server-only";
import { apiFetch, ApiPagination } from "./api";
import { Wallet, WalletTransaction } from "./types";

export async function getWallet(page = 1): Promise<{
  wallet: Wallet | null;
  transactions: WalletTransaction[];
  pagination: ApiPagination | null;
}> {
  const res = await apiFetch<{
    wallet: Wallet;
    transactions: WalletTransaction[];
  }>(`/wallet?page=${page}&limit=20`);
  return {
    wallet: res.ok ? (res.data?.wallet ?? null) : null,
    transactions: res.ok ? (res.data?.transactions ?? []) : [],
    pagination: res.pagination ?? null,
  };
}
