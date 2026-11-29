import type { PrismaClient } from "@prisma/client";
import { Decimal } from "../../core/decimal.js";
import { fetchWiseStatement } from "./wise-statements.js";

/**
 * Reconciles the ledger's Wise-rail credits against Wise's own statement.
 *
 * The point is to answer one question the ledger alone cannot: are the balances
 * we recorded actually backed by funds sitting at the provider? Anything the
 * ledger credits but Wise's statement does not show is *not* provider-confirmed
 * money. Read-only — it writes nothing and moves nothing.
 */

export interface WiseReconciliationItem {
  reference: string | null;
  amount: string;
  currency: string;
  date: string | null;
  counterparty: string | null;
}

export interface WiseReconciliationReport {
  currency: string;
  intervalStart: string;
  intervalEnd: string;
  provider: { count: number; total: string };
  ledger: { count: number; total: string };
  matched: { count: number; total: string };
  /** Real credits Wise holds that the ledger never recorded. */
  providerOnly: WiseReconciliationItem[];
  /** Ledger credits with no matching entry in the provider statement. */
  ledgerOnly: WiseReconciliationItem[];
  reconciled: boolean;
  notes: string;
}

function sumAmount(items: { amount: string }[]): string {
  return items
    .reduce((sum, item) => sum.plus(new Decimal(item.amount)), new Decimal(0))
    .toFixed(2);
}

export async function reconcileWiseInbound(
  prisma: PrismaClient,
  currency: string,
  intervalStart: string,
  intervalEnd: string,
): Promise<WiseReconciliationReport | null> {
  const upper = currency.toUpperCase();
  const statement = await fetchWiseStatement(upper, intervalStart, intervalEnd);
  if (!statement) return null;

  const providerCredits: WiseReconciliationItem[] = statement.transactions
    .filter((transaction) => transaction.type === "CREDIT")
    .map((transaction) => ({
      reference: transaction.referenceNumber,
      amount: new Decimal(transaction.amount || "0").toFixed(2),
      currency: (transaction.currency || upper).toUpperCase(),
      date: transaction.date || null,
      counterparty: transaction.senderName ?? transaction.description ?? null,
    }));

  const entries = await prisma.journalEntry.findMany({
    where: {
      source: "INBOUND",
      status: "POSTED",
      postedAt: { gte: new Date(intervalStart), lte: new Date(intervalEnd) },
      metadata: { path: ["provider"], equals: "WISE" },
    },
    select: {
      metadata: true,
      postedAt: true,
      lines: {
        select: {
          credit: true,
          currency: true,
          account: { select: { code: true } },
        },
      },
    },
  });

  const ledgerCredits: WiseReconciliationItem[] = entries
    .map<WiseReconciliationItem | null>((entry) => {
      const creditLines = entry.lines.filter((line) =>
        new Decimal(line.credit.toString()).gt(0),
      );
      if (creditLines.length === 0) return null;
      const currency = (
        creditLines[0].currency || upper
      ).toUpperCase();
      if (currency !== upper) return null;
      const metadata = (entry.metadata ?? {}) as Record<string, unknown>;
      const reference =
        typeof metadata.transferReference === "string"
          ? metadata.transferReference
          : null;
      return {
        reference,
        amount: sumAmount(
          creditLines.map((line) => ({ amount: line.credit.toString() })),
        ),
        currency,
        date: entry.postedAt ? entry.postedAt.toISOString() : null,
        counterparty: creditLines[0].account?.code ?? null,
      };
    })
    .filter((item): item is WiseReconciliationItem => item !== null);

  // ── Match: reference number first, then amount ──────────────────────────
  const providerUsed = providerCredits.map(() => false);
  const ledgerUsed = ledgerCredits.map(() => false);
  const matched: WiseReconciliationItem[] = [];

  const ledgerIndexByReference = new Map<string, number[]>();
  ledgerCredits.forEach((item, index) => {
    if (!item.reference) return;
    const key = item.reference.toLowerCase();
    const list = ledgerIndexByReference.get(key) ?? [];
    list.push(index);
    ledgerIndexByReference.set(key, list);
  });
  providerCredits.forEach((item, index) => {
    if (!item.reference) return;
    const candidates = ledgerIndexByReference.get(item.reference.toLowerCase());
    const match = candidates?.find((candidate) => !ledgerUsed[candidate]);
    if (match === undefined) return;
    ledgerUsed[match] = true;
    providerUsed[index] = true;
    matched.push(item);
  });

  ledgerCredits.forEach((item, index) => {
    if (ledgerUsed[index]) return;
    const match = providerCredits.findIndex(
      (candidate, candidateIndex) =>
        !providerUsed[candidateIndex] && candidate.amount === item.amount,
    );
    if (match === -1) return;
    providerUsed[match] = true;
    ledgerUsed[index] = true;
    matched.push(providerCredits[match]);
  });

  const providerOnly = providerCredits.filter((_, index) => !providerUsed[index]);
  const ledgerOnly = ledgerCredits.filter((_, index) => !ledgerUsed[index]);
  const reconciled = providerOnly.length === 0 && ledgerOnly.length === 0;

  const notes = reconciled
    ? "Every ledger credit on this rail is backed by a matching entry in the provider statement, and every provider credit was recorded."
    : "The ledger and the provider statement disagree. `ledgerOnly` credits are recorded but NOT confirmed by Wise — treat them as unbacked. `providerOnly` credits are real funds held at Wise that the ledger has not recorded.";

  return {
    currency: upper,
    intervalStart,
    intervalEnd,
    provider: { count: providerCredits.length, total: sumAmount(providerCredits) },
    ledger: { count: ledgerCredits.length, total: sumAmount(ledgerCredits) },
    matched: { count: matched.length, total: sumAmount(matched) },
    providerOnly,
    ledgerOnly,
    reconciled,
    notes,
  };
}
