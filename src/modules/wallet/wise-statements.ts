import { config } from "../../config/index.js";
import { logger } from "../../core/logger.js";
import {
  getWiseBalance,
  isWiseProvisioningEnabled,
  wiseRequest,
} from "./wise-virtual-account.js";

/**
 * Wise balance statements.
 *
 * The webhook rail only tells us what Wise pushed to us. A statement is the
 * provider's own record of every movement on a balance, so it is the only thing
 * that can prove a ledger credit is backed by real funds at Wise. Everything
 * here is read-only — it never moves money and never writes to the ledger.
 *
 * https://docs.wise.com/api-docs/api-reference/balance-statement
 */

export interface WiseStatementTransaction {
  type: "CREDIT" | "DEBIT" | "UNKNOWN";
  /** ISO 8601 timestamp of the movement on the Wise balance. */
  date: string;
  /** Positive magnitude of the movement, 2dp string. */
  amount: string;
  currency: string;
  /** Wise's own reference for the movement — matches a webhook transfer reference. */
  referenceNumber: string | null;
  /** Wise's `details.type`, e.g. "DEPOSIT", "TRANSFER", "CONVERSION". */
  detailsType: string | null;
  senderName: string | null;
  description: string | null;
}

export interface WiseStatement {
  currency: string;
  balanceId: string;
  intervalStart: string;
  intervalEnd: string;
  transactions: WiseStatementTransaction[];
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {};
}

function text(...values: unknown[]): string | undefined {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number") return String(value);
  }
  return undefined;
}

function normalizeType(raw: string | undefined): WiseStatementTransaction["type"] {
  const value = raw?.toUpperCase();
  if (value === "CREDIT") return "CREDIT";
  if (value === "DEBIT") return "DEBIT";
  return "UNKNOWN";
}

function normalizeTransaction(node: unknown): WiseStatementTransaction {
  const record = asRecord(node);
  const details = asRecord(record.details);
  const amountBlock = asRecord(record.amount);
  const amountValue = amountBlock.value ?? record.amount;
  return {
    type: normalizeType(text(record.type)),
    date: text(record.date) ?? "",
    amount:
      amountValue === undefined || amountValue === null
        ? "0"
        : String(amountValue),
    currency: (text(amountBlock.currency, record.currency) ?? "").toUpperCase(),
    referenceNumber:
      text(
        details.referenceNumber,
        details.paymentReference,
        record.referenceNumber,
      ) ?? null,
    detailsType: text(details.type) ?? null,
    senderName: text(details.senderName, details.payerName) ?? null,
    description: text(details.description, record.description) ?? null,
  };
}

/**
 * Fetches the provider's own statement for a currency's balance over
 * `[intervalStart, intervalEnd]` (ISO 8601). Returns `null` when Wise
 * provisioning is not configured or the profile holds no balance in that
 * currency.
 */
export async function fetchWiseStatement(
  currency: string,
  intervalStart: string,
  intervalEnd: string,
): Promise<WiseStatement | null> {
  if (!isWiseProvisioningEnabled()) return null;
  const upper = currency.toUpperCase();
  const balance = await getWiseBalance(upper);
  if (!balance) return null;

  const path =
    `/v1/profiles/${config.wise.profileId}/balance-statements/` +
    `${balance.balanceId}/statement.json` +
    `?currency=${encodeURIComponent(upper)}` +
    `&intervalStart=${encodeURIComponent(intervalStart)}` +
    `&intervalEnd=${encodeURIComponent(intervalEnd)}` +
    `&type=COMPACT`;

  const response = await wiseRequest<Record<string, unknown>>("GET", path);
  const transactions = (
    Array.isArray(response.transactions) ? response.transactions : []
  ).map(normalizeTransaction);

  logger.info(
    { currency: upper, balanceId: balance.balanceId, transactions: transactions.length },
    "Wise statement fetched",
  );

  return {
    currency: upper,
    balanceId: balance.balanceId,
    intervalStart,
    intervalEnd,
    transactions,
  };
}
