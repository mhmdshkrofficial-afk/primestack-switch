import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { sendSuccess } from "../../shared/utils/response.js";
import { getWiseBalance, isWiseProvisioningEnabled } from "./wise-virtual-account.js";
import { prisma } from "../../core/database.js";
import { ValidationError, ForbiddenError } from "../../core/errors.js";
import { Decimal } from "../../core/decimal.js";
import "../plugins/auth.js";

/**
 * Get the Wise balance for display on the Vault Bank page.
 * Returns the ledger balance in SYSTEM-FUNDING-* accounts which represents
 * funds that have been credited from Wise webhooks.
 */
export function registerWiseBalanceRoutes(app: FastifyInstance): void {
  app.get("/admin/wallets/wise-balance", { preHandler: (app as any).authenticate }, async (request: FastifyRequest, reply: FastifyReply) => {
    const query = request.query as Record<string, unknown>;
    const currency = (query.currency as string | undefined)?.toUpperCase() || "USD";

    // Get the SYSTEM-FUNDING-* account balance from the ledger
    const accountCode = `SYSTEM-FUNDING-${currency}`;
    const account = await prisma.account.findUnique({
      where: { code: accountCode },
      select: { balance: true },
    });

    // If account doesn't exist or has no balance, fall back to Wise API balance
    if (!account || !account.balance || new Decimal(account.balance).eq(0)) {
      const wiseBalance = await getWiseBalance(currency);
      if (!wiseBalance) {
        throw new ValidationError(`No balance found for ${currency}`);
      }
      return sendSuccess(reply, wiseBalance);
    }

    // Return the ledger balance as the Wise balance (funds that arrived via Wise webhook)
    void sendSuccess(reply, {
      balanceId: accountCode,
      amount: account.balance.toString(),
    });
  });
}
