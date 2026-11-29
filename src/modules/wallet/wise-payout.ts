import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { sendSuccess } from "../../shared/utils/response.js";
import { executeWisePayout } from "./wise-outbound.js";
import { prisma } from "../../core/database.js";
import { ValidationError, ForbiddenError } from "../../core/errors.js";
import "./../plugins/auth.js";

/**
 * Execute a Wise payout from the platform's Wise balance to an external bank.
 */
export function registerWisePayoutRoutes(app: FastifyInstance): void {
  app.post("/admin/wallets/wise-payout", { preHandler: (app as any).authenticate }, async (request: FastifyRequest, reply: FastifyReply) => {
    const body = request.body as Record<string, unknown>;

    const amount = body.amount;
    if (!amount || typeof amount !== 'string') {
      throw new ValidationError("amount is required");
    }

    const recipient = body.recipient as Record<string, unknown>;
    if (!recipient) {
      throw new ValidationError("recipient is required");
    }

    const accountHolderName = (recipient as Record<string, unknown>).accountHolderName as string;
    if (!accountHolderName || accountHolderName.trim() === '') {
      throw new ValidationError("accountHolderName is required");
    }

    const currency = (body.currency as string | undefined)?.toUpperCase() || "USD";
    const reference = (body.reference as string | undefined) || `PAYOUT-${Date.now()}`;
    const description = (body.description as string | undefined) || `Wise payout to ${accountHolderName}`;

    // Get the postedBy from request.user
    const user = request.user as { id?: string; email?: string } | undefined;
    const postedBy = user?.email || user?.id || "admin";

    const result = await executeWisePayout({
      amount,
      currency,
      reference,
      description,
      postedBy,
      recipient: recipient as any,
    });

    void sendSuccess(reply, result);
  });
}
