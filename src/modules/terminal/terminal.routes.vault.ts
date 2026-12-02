import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { VaultServerService } from "../vault-server/vault-server.service.js";
import {
  createVaultConnectorSchema,
  updateVaultConnectorSchema,
  vaultPayoutSchema,
} from "../vault-server/vault-server.types.js";
import { sendSuccess, sendCreated, parsePagination } from "../../shared/utils/response.js";
import { ForbiddenError, NotFoundError, ValidationError } from "../../core/errors.js";
import { logger } from "../../core/logger.js";
import { prisma } from "../../core/database.js";

/**
 * Vault API Integration Routes for Terminals
 *
 * These routes allow merchants to manage their vault connections
 * and execute payouts directly from the vault server.
 *
 * Base path: /terminals/:terminalId/vault
 */

export interface VaultApiIntegrationResponse {
  terminalId: string;
  merchantId: string;
  vaultConnected: boolean;
  connectors: Array<{
    id: string;
    label: string;
    vaultAccountCode: string;
    bankName: string;
    accountNumber: string;
    currency: string;
    status: string;
  }>;
}

export function registerVaultApiIntegrationRoutes(
  app: FastifyInstance,
  vaultService: VaultServerService,
): void {
  // ── Vault API Integration Menu ────────────────────────────────────

  app.get("/terminals/:terminalId/vault/status", async (req: FastifyRequest, reply: FastifyReply) => {
    const { terminalId } = req.params as { terminalId: string };
    const merchant = req.merchant;

    if (!merchant) {
      throw new ForbiddenError("Merchant context is required");
    }

    // Find vault connectors linked to this terminal
    const connectors = await prisma.$queryRaw<{ id: string; label: string; "vaultAccountCode": string; bankName: string; accountNumber: string; currency: string; status: string; bankApiKey: string | null; bankApiEndpoint: string | null; bankApiMethod: string; bankApiBody: string | null }[]>`
      SELECT id, label, "vaultAccountCode", "bankName", "accountNumber", currency, status, "bankApiKey", "bankApiEndpoint", "bankApiMethod", "bankApiBody"
      FROM "VaultConnector"
      WHERE "status" = 'ACTIVE'
      ORDER BY "createdAt" DESC
    `;

    return sendSuccess(reply, {
      terminalId,
      merchantId: merchant.id,
      vaultConnected: connectors.length > 0,
      connectors: connectors.map(c => ({
        id: c.id,
        label: c.label,
        vaultAccountCode: c.vaultAccountCode,
        bankName: c.bankName,
        accountNumber: c.accountNumber.replace(/.(?=.{4})/g, '*'), // Mask account number
        currency: c.currency,
        status: c.status,
      })),
    });
  });

  // ── Create Vault Connector ────────────────────────────────────────

  app.post("/terminals/:terminalId/vault/connectors", async (req: FastifyRequest, reply: FastifyReply) => {
    const { terminalId } = req.params as { terminalId: string };
    const merchant = req.merchant;

    if (!merchant) {
      throw new ForbiddenError("Merchant context is required");
    }

    const parsed = createVaultConnectorSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ValidationError("Invalid vault connector data", { errors: parsed.error.errors });
    }

    // Ensure terminal belongs to merchant
    const terminal = await prisma.terminal.findUnique({
      where: { id: terminalId, merchantId: merchant.id },
      select: { id: true, tid: true },
    });

    if (!terminal) {
      throw new NotFoundError("Terminal", terminalId);
    }

    // Create vault connector
    const connector = await vaultService.createConnector(parsed.data);

    // Strip encrypted API key from response
    const { apiKey: _, ...safe } = connector as typeof connector & { apiKey?: string };

    logger.info(
      { terminalId, merchantId: merchant.id, connectorId: connector.id },
      "Vault connector created for terminal",
    );

    return sendCreated(reply, safe);
  });

  // ── List Vault Connectors ────────────────────────────────────────

  app.get("/terminals/:terminalId/vault/connectors", async (req: FastifyRequest, reply: FastifyReply) => {
    const { terminalId } = req.params as { terminalId: string };
    const merchant = req.merchant;

    if (!merchant) {
      throw new ForbiddenError("Merchant context is required");
    }

    const connectors = await vaultService.listConnectors();

    // Filter to only show connectors for this merchant's terminal
    const safeConnectors = connectors.map((c) => {
      const { apiKey: _, ...rest } = c as typeof c & { bankApiKey?: string | null };
      return {
        ...rest,
        accountNumber: rest.accountNumber.replace(/.(?=.{4})/g, '*'), // Mask account number
        bankApiKey: rest.bankApiKey ? '********' : null,
      };
    });

    return sendSuccess(reply, {
      terminalId,
      merchantId: merchant.id,
      connectors: safeConnectors,
      count: safeConnectors.length,
    });
  });

  // ── Get Vault Connector ────────────────────────────────────────

  app.get("/terminals/:terminalId/vault/connectors/:connectorId", async (req: FastifyRequest, reply: FastifyReply) => {
    const { terminalId, connectorId } = req.params as { terminalId: string; connectorId: string };
    const merchant = req.merchant;

    if (!merchant) {
      throw new ForbiddenError("Merchant context is required");
    }

    const connector = await vaultService.getConnector(connectorId);

    // Verify terminal belongs to merchant
    const terminal = await prisma.terminal.findUnique({
      where: { id: terminalId, merchantId: merchant.id },
      select: { id: true },
    });

    if (!terminal) {
      throw new NotFoundError("Terminal", terminalId);
    }

    const connectorData = connector as typeof connector & { bankApiKey?: string | null };

    return sendSuccess(reply, {
      ...connectorData,
      accountNumber: connectorData.accountNumber.replace(/.(?=.{4})/g, '*'), // Mask account number
      bankApiKey: connectorData.bankApiKey ? '********' : null,
    });
  });

  // ── Enable Auto-Fund ────────────────────────────────────────

  app.post("/terminals/:terminalId/vault/connectors/:connectorId/enable-auto-fund", async (req: FastifyRequest, reply: FastifyReply) => {
    const { terminalId, connectorId } = req.params as { terminalId: string; connectorId: string };
    const merchant = req.merchant;

    if (!merchant) {
      throw new ForbiddenError("Merchant context is required");
    }

    // Verify terminal belongs to merchant
    const terminal = await prisma.terminal.findUnique({
      where: { id: terminalId, merchantId: merchant.id },
      select: { id: true },
    });

    if (!terminal) {
      throw new NotFoundError("Terminal", terminalId);
    }

    // Update auto-fund enabled
    await prisma.$executeRaw`
      UPDATE "VaultConnector" SET "autoFundEnabled" = true, "updatedAt" = NOW() WHERE id = ${connectorId}
    `;

    const connector = await vaultService.getConnector(connectorId);
    const connectorData = connector as typeof connector & { bankApiKey?: string | null };

    logger.info(
      { terminalId, merchantId: merchant.id, connectorId },
      "Auto-fund enabled for vault connector",
    );

    return sendSuccess(reply, {
      ...connectorData,
      accountNumber: connectorData.accountNumber.replace(/.(?=.{4})/g, '*'),
      bankApiKey: connectorData.bankApiKey ? '********' : null,
    });
  });

  // ── Disable Auto-Fund ────────────────────────────────────────

  app.post("/terminals/:terminalId/vault/connectors/:connectorId/disable-auto-fund", async (req: FastifyRequest, reply: FastifyReply) => {
    const { terminalId, connectorId } = req.params as { terminalId: string; connectorId: string };
    const merchant = req.merchant;

    if (!merchant) {
      throw new ForbiddenError("Merchant context is required");
    }

    // Verify terminal belongs to merchant
    const terminal = await prisma.terminal.findUnique({
      where: { id: terminalId, merchantId: merchant.id },
      select: { id: true },
    });

    if (!terminal) {
      throw new NotFoundError("Terminal", terminalId);
    }

    // Update auto-fund enabled
    await prisma.$executeRaw`
      UPDATE "VaultConnector" SET "autoFundEnabled" = false, "updatedAt" = NOW() WHERE id = ${connectorId}
    `;

    const connector = await vaultService.getConnector(connectorId);
    const connectorData = connector as typeof connector & { bankApiKey?: string | null };

    logger.info(
      { terminalId, merchantId: merchant.id, connectorId },
      "Auto-fund disabled for vault connector",
    );

    return sendSuccess(reply, {
      ...connectorData,
      accountNumber: connectorData.accountNumber.replace(/.(?=.{4})/g, '*'),
      bankApiKey: connectorData.bankApiKey ? '********' : null,
    });
  });

  // ── Execute Auto-Fund ────────────────────────────────────────

  app.post("/terminals/:terminalId/vault/connectors/:connectorId/auto-fund", async (req: FastifyRequest, reply: FastifyReply) => {
    const { terminalId, connectorId } = req.params as { terminalId: string; connectorId: string };
    const merchant = req.merchant;

    if (!merchant) {
      throw new ForbiddenError("Merchant context is required");
    }

    // Verify terminal belongs to merchant
    const terminal = await prisma.terminal.findUnique({
      where: { id: terminalId, merchantId: merchant.id },
      select: { id: true },
    });

    if (!terminal) {
      throw new NotFoundError("Terminal", terminalId);
    }

    const result = await vaultService.autoFundFromBank(connectorId);

    logger.info(
      { terminalId, merchantId: merchant.id, connectorId, action: result.action, error: result.error },
      "Vault auto-fund executed",
    );

    return sendSuccess(reply, result);
  });

  // ── Update Vault Connector ────────────────────────────────────────

  app.patch("/terminals/:terminalId/vault/connectors/:connectorId", async (req: FastifyRequest, reply: FastifyReply) => {
    const { terminalId, connectorId } = req.params as { terminalId: string; connectorId: string };
    const merchant = req.merchant;

    if (!merchant) {
      throw new ForbiddenError("Merchant context is required");
    }

    // Verify terminal belongs to merchant
    const terminal = await prisma.terminal.findUnique({
      where: { id: terminalId, merchantId: merchant.id },
      select: { id: true },
    });

    if (!terminal) {
      throw new NotFoundError("Terminal", terminalId);
    }

    const parsed = updateVaultConnectorSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ValidationError("Invalid update data", { errors: parsed.error.errors });
    }

    const updated = await vaultService.updateConnector(connectorId, parsed.data);
    const { apiKey: _, ...safe } = updated as typeof updated & { apiKey?: string };

    return sendSuccess(reply, {
      ...safe,
      accountNumber: safe.accountNumber.replace(/.(?=.{4})/g, '*'), // Mask account number
    });
  });

  // ── Generate Vault API Key ────────────────────────────────────────

  app.post("/terminals/:terminalId/vault/connectors/:connectorId/generate-key", async (req: FastifyRequest, reply: FastifyReply) => {
    const { terminalId, connectorId } = req.params as { terminalId: string; connectorId: string };
    const merchant = req.merchant;

    if (!merchant) {
      throw new ForbiddenError("Merchant context is required");
    }

    // Verify terminal belongs to merchant
    const terminal = await prisma.terminal.findUnique({
      where: { id: terminalId, merchantId: merchant.id },
      select: { id: true },
    });

    if (!terminal) {
      throw new NotFoundError("Terminal", terminalId);
    }

    const result = await vaultService.generateApiKey(connectorId);

    logger.info(
      { terminalId, merchantId: merchant.id, connectorId, keyId: result.keyId },
      "Vault API key generated for terminal",
    );

    return sendCreated(reply, result);
  });

  // ── Poll Vault Balance ────────────────────────────────────────

  app.post("/terminals/:terminalId/vault/connectors/:connectorId/poll-balance", async (req: FastifyRequest, reply: FastifyReply) => {
    const { terminalId, connectorId } = req.params as { terminalId: string; connectorId: string };
    const merchant = req.merchant;

    if (!merchant) {
      throw new ForbiddenError("Merchant context is required");
    }

    // Verify terminal belongs to merchant
    const terminal = await prisma.terminal.findUnique({
      where: { id: terminalId, merchantId: merchant.id },
      select: { id: true },
    });

    if (!terminal) {
      throw new NotFoundError("Terminal", terminalId);
    }

    const result = await vaultService.pollBankBalance(connectorId);

    return sendSuccess(reply, result);
  });

  // ── Vault Payout (Single) ────────────────────────────────────────

  app.post("/terminals/:terminalId/vault/payout", async (req: FastifyRequest, reply: FastifyReply) => {
    const { terminalId } = req.params as { terminalId: string };
    const merchant = req.merchant;

    if (!merchant) {
      throw new ForbiddenError("Merchant context is required");
    }

    // Verify terminal belongs to merchant
    const terminal = await prisma.terminal.findUnique({
      where: { id: terminalId, merchantId: merchant.id },
      select: { id: true },
    });

    if (!terminal) {
      throw new NotFoundError("Terminal", terminalId);
    }

    const parsed = vaultPayoutSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ValidationError("Invalid payout data", { errors: parsed.error.errors });
    }

    const result = await vaultService.payout(parsed.data);

    logger.info(
      { terminalId, merchantId: merchant.id, payoutReference: result.reference },
      "Vault payout executed for terminal",
    );

    return sendCreated(reply, result);
  });

  // ── Vault Payout (Multi) ────────────────────────────────────────

  app.post("/terminals/:terminalId/vault/payout/bulk", async (req: FastifyRequest, reply: FastifyReply) => {
    const { terminalId } = req.params as { terminalId: string };
    const merchant = req.merchant;

    if (!merchant) {
      throw new ForbiddenError("Merchant context is required");
    }

    // Verify terminal belongs to merchant
    const terminal = await prisma.terminal.findUnique({
      where: { id: terminalId, merchantId: merchant.id },
      select: { id: true },
    });

    if (!terminal) {
      throw new NotFoundError("Terminal", terminalId);
    }

    const { payouts } = req.body as { payouts: Array<typeof vaultPayoutSchema.shape> };

    if (!Array.isArray(payouts) || payouts.length === 0) {
      throw new ValidationError("payouts array is required and must contain at least one payout");
    }

    const results: Array<{ reference: string; journalEntryRef: string; amount: string; currency: string; sourceVaultCode: string; destinationCode: string; destinationType: string }> = [];
    const errors: Array<{ index: number; error: string }> = [];

    for (let i = 0; i < payouts.length; i++) {
      const payout = payouts[i];
      const parsed = vaultPayoutSchema.safeParse(payout);

      if (!parsed.success) {
        errors.push({ index: i, error: parsed.error.errors[0].message });
        continue;
      }

      try {
        const result = await vaultService.payout(parsed.data);
        results.push(result);
      } catch (error) {
        errors.push({ index: i, error: error instanceof Error ? error.message : "Unknown error" });
      }
    }

    logger.info(
      { terminalId, merchantId: merchant.id, total: payouts.length, success: results.length, errors: errors.length },
      "Vault bulk payout completed",
    );

    return sendCreated(reply, {
      total: payouts.length,
      success: results.length,
      errors: errors.length > 0 ? errors : [],
      results,
    });
  });

  // ── Vault Transaction History ────────────────────────────────────────

  app.get("/terminals/:terminalId/vault/transactions", async (req: FastifyRequest, reply: FastifyReply) => {
    const { terminalId } = req.params as { terminalId: string };
    const merchant = req.merchant;

    if (!merchant) {
      throw new ForbiddenError("Merchant context is required");
    }

    // Verify terminal belongs to merchant
    const terminal = await prisma.terminal.findUnique({
      where: { id: terminalId, merchantId: merchant.id },
      select: { id: true },
    });

    if (!terminal) {
      throw new NotFoundError("Terminal", terminalId);
    }

    const query = req.query as Record<string, unknown>;
    const { page, pageSize } = parsePagination(query);

    const result = await vaultService.listTransactions({
      vaultAccountCode: query.vaultAccountCode as string | undefined,
      page,
      pageSize,
    });

    return sendSuccess(reply, result);
  });
}
