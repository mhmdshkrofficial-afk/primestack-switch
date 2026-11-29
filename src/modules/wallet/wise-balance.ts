import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { sendSuccess } from "../../shared/utils/response.js";
import { getWiseBalance, isWiseProvisioningEnabled } from "./wise-virtual-account.js";
import { ValidationError, ForbiddenError } from "../../core/errors.js";
import "./../plugins/auth.js";

/**
 * Get the current balance from Wise API.
 * This is the actual balance in your Wise virtual account.
 */
export function registerWiseBalanceRoutes(app: FastifyInstance): void {
  app.get("/admin/wallets/wise-balance", { preHandler: (app as any).authenticate }, async (request: FastifyRequest, reply: FastifyReply) => {
    if (!isWiseProvisioningEnabled()) {
      throw new ForbiddenError("Wise virtual account provisioning is not enabled");
    }

    const query = request.query as Record<string, unknown>;
    const currency = (query.currency as string | undefined)?.toUpperCase() || "USD";

    const balance = await getWiseBalance(currency);
    if (!balance) {
      throw new ValidationError(`No Wise ${currency} balance found`);
    }

    void sendSuccess(reply, balance);
  });
}
