import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { createHmac, timingSafeEqual } from "crypto";
import { ForbiddenError, ValidationError } from "../../core/errors.js";
import { sendCreated, sendSuccess, parsePagination } from "../../shared/utils/response.js";
import { logger } from "../../core/logger.js";
import { VaultServerService } from "./vault-server.service.js";
import { vaultServerDashboardHtml } from "./vault-server.dashboard.js";
import {
  createVaultConnectorSchema,
  updateVaultConnectorSchema,
  vaultReceiveSchema,
  vaultPayoutSchema,
  storeFundsSchema,
  createBeneficiarySchema,
  updateBeneficiarySchema,
  multiPayoutSchema,
} from "./vault-server.types.js";

const VAULT_SIGNATURE_HEADER = "x-vault-signature";
const VAULT_TIMESTAMP_HEADER = "x-vault-timestamp";
const VAULT_API_KEY_HEADER   = "x-vault-api-key";
const VAULT_EVENT_ID_HEADER  = "x-vault-event-id";

/**
 * Vault Server Routes
 *
 * Public:
 *   POST /vault/receive                               — bank/processor pushes fund notification
 *
 * Admin-only (JWT + role SUPER_ADMIN | ADMIN | OPERATOR):
 *   GET  /admin/vault/identity
 *
 *   Connectors:
 *   POST   /admin/vault/connectors
 *   GET    /admin/vault/connectors
 *   GET    /admin/vault/connectors/:id
 *   PATCH  /admin/vault/connectors/:id
 *   POST   /admin/vault/connectors/:id/generate-key
 *   POST   /admin/vault/connectors/:id/poll-balance
 *   POST   /admin/vault/connectors/:id/enable-auto-fund
 *   POST   /admin/vault/connectors/:id/disable-auto-fund
 *   POST   /admin/vault/connectors/:id/auto-fund
 *
 *   Fund Store (hold funds in vault):
 *   POST   /admin/vault/store                         — manually store a fund batch
 *   GET    /admin/vault/store                         — list all stored fund batches
 *   GET    /admin/vault/store/:id                     — get a specific fund store record
 *
 *   Beneficiaries (saved payout destinations):
 *   POST   /admin/vault/connectors/:id/beneficiaries
 *   GET    /admin/vault/connectors/:id/beneficiaries
 *   PATCH  /admin/vault/beneficiaries/:id
 *   DELETE /admin/vault/beneficiaries/:id
 *
 *   Payouts:
 *   POST   /admin/vault/payout                        — single destination payout
 *   POST   /admin/vault/payout/multi                  — fan-out to multiple destinations
 *
 *   Audit:
 *   GET    /admin/vault/transactions
 */
export function registerVaultServerRoutes(
  app: FastifyInstance,
  service: VaultServerService,
): void {

  // ── Platform UI ──────────────────────────────────────────────
  app.get("/platform/vault-server", async (_req: FastifyRequest, reply: FastifyReply) => {
    return reply.type("text/html").send(vaultServerDashboardHtml);
  });

  // ── Public receive endpoint ──────────────────────────────────
  app.post("/vault/receive", async (req: FastifyRequest, reply: FastifyReply) => {
    const apiKey    = req.headers[VAULT_API_KEY_HEADER] as string | undefined;
    const signature = req.headers[VAULT_SIGNATURE_HEADER] as string | undefined;
    const timestamp = req.headers[VAULT_TIMESTAMP_HEADER] as string | undefined;
    const eventId   = req.headers[VAULT_EVENT_ID_HEADER] as string | undefined;

    if (!apiKey) {
      throw new ValidationError(`Missing ${VAULT_API_KEY_HEADER} header`);
    }

    const connector = await service.verifyApiKey(apiKey);

    if (timestamp) {
      const ts = Number(timestamp);
      if (!Number.isFinite(ts) || Math.abs(Date.now() - ts) > 10 * 60 * 1000) {
        throw new ValidationError("Vault timestamp is expired or invalid");
      }
      if (signature) {
        const body     = req.body ? JSON.stringify(req.body) : "";
        const expected = createHmac("sha256", apiKey).update(`${timestamp}${body}`).digest("hex");
        const sigBuf   = Buffer.from(signature.replace(/^0x/, ""), "hex");
        const expBuf   = Buffer.from(expected, "hex");
        if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
          logger.warn({ ip: req.ip, connectorId: connector.id }, "Vault receive: signature mismatch");
          throw new ValidationError("Vault signature is invalid");
        }
      }
    }

    const body = req.body as Record<string, unknown>;
    if (!body.eventId && eventId)              body.eventId          = eventId;
    if (!body.vaultAccountCode)                body.vaultAccountCode = connector.vaultAccountCode;

    const parsed = vaultReceiveSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError("Invalid vault receive payload", { errors: parsed.error.errors });
    }

    const result = await service.receiveInbound(parsed.data);

    logger.info(
      { connectorId: connector.id, eventId: parsed.data.eventId,
        amount: result.amount, currency: result.currency,
        duplicate: result.duplicate },
      "Vault receive processed",
    );

    return reply.status(result.duplicate ? 200 : 201).send({
      success: true,
      data: { ...result, connector: { id: connector.id, label: connector.label } },
    });
  });

  // ── Admin routes ─────────────────────────────────────────────
  app.register(async (adminApp) => {
    adminApp.addHook("preHandler", async (request, reply) => {
      await adminApp.authenticate(request, reply);
      const role = (request.user as { role?: string } | undefined)?.role;
      if (!role || !["SUPER_ADMIN", "ADMIN", "OPERATOR"].includes(role)) {
        throw new ForbiddenError("Your admin role cannot access vault server management");
      }
    });

    // ── Identity ───────────────────────────────────────────────
    adminApp.get("/admin/vault/identity", async (_req, reply) => {
      return sendSuccess(reply, service.getIdentity());
    });

    // ── Connectors ─────────────────────────────────────────────
    adminApp.post("/admin/vault/connectors", async (req, reply) => {
      const parsed = createVaultConnectorSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ValidationError("Invalid connector data", { errors: parsed.error.errors });
      }
      const connector = await service.createConnector(parsed.data);
      const { apiKey: _, ...safe } = connector as typeof connector & { apiKey?: string };
      return sendCreated(reply, safe);
    });

    adminApp.get("/admin/vault/connectors", async (_req, reply) => {
      const connectors = await service.listConnectors();
      const safe = connectors.map(({ apiKey: _, ...c }) => c);
      return sendSuccess(reply, safe);
    });

    adminApp.get("/admin/vault/connectors/:id", async (req, reply) => {
      const { id } = req.params as { id: string };
      const connector = await service.getConnector(id);
      const { apiKey: _, ...safe } = connector as typeof connector & { apiKey?: string };
      return sendSuccess(reply, safe);
    });

    adminApp.patch("/admin/vault/connectors/:id", async (req, reply) => {
      const { id } = req.params as { id: string };
      const parsed = updateVaultConnectorSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ValidationError("Invalid update", { errors: parsed.error.errors });
      }
      const updated = await service.updateConnector(id, parsed.data);
      const { apiKey: _, ...safe } = updated as typeof updated & { apiKey?: string };
      return sendSuccess(reply, safe);
    });

    adminApp.post("/admin/vault/connectors/:id/generate-key", async (req, reply) => {
      const { id } = req.params as { id: string };
      const result = await service.generateApiKey(id);
      logger.info({ connectorId: id, keyId: result.keyId }, "Vault API key generated and returned");
      return sendCreated(reply, result);
    });

    adminApp.post("/admin/vault/connectors/:id/poll-balance", async (req, reply) => {
      const { id } = req.params as { id: string };
      return sendSuccess(reply, await service.pollBankBalance(id));
    });

    adminApp.post("/admin/vault/connectors/:id/enable-auto-fund", async (req, reply) => {
      const { id } = req.params as { id: string };
      await service.setAutoFund(id, true);
      const connector = await service.getConnector(id);
      const { apiKey: _, ...safe } = connector as typeof connector & { apiKey?: string };
      return sendSuccess(reply, safe);
    });

    adminApp.post("/admin/vault/connectors/:id/disable-auto-fund", async (req, reply) => {
      const { id } = req.params as { id: string };
      await service.setAutoFund(id, false);
      const connector = await service.getConnector(id);
      const { apiKey: _, ...safe } = connector as typeof connector & { apiKey?: string };
      return sendSuccess(reply, safe);
    });

    adminApp.post("/admin/vault/connectors/:id/auto-fund", async (req, reply) => {
      const { id } = req.params as { id: string };
      return sendSuccess(reply, await service.autoFundFromBank(id));
    });

    // ── Fund Store ─────────────────────────────────────────────
    // Store a manually-confirmed fund batch in the vault
    adminApp.post("/admin/vault/store", async (req, reply) => {
      const parsed = storeFundsSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ValidationError("Invalid fund store data", { errors: parsed.error.errors });
      }
      const store = await service.storeFunds(parsed.data);
      return sendCreated(reply, store);
    });

    // List all fund store batches
    adminApp.get("/admin/vault/store", async (req, reply) => {
      const query = req.query as Record<string, unknown>;
      const { page, pageSize } = parsePagination(query);
      const result = await service.listFundStores({
        connectorId: query.connectorId as string | undefined,
        status:      query.status      as string | undefined,
        currency:    query.currency    as string | undefined,
        page,
        pageSize,
      });
      return sendSuccess(reply, result);
    });

    // Get a specific fund store record
    adminApp.get("/admin/vault/store/:id", async (req, reply) => {
      const { id } = req.params as { id: string };
      return sendSuccess(reply, await service.getFundStore(id));
    });

    // ── Beneficiaries ──────────────────────────────────────────
    // Add a saved payout destination to a connector
    adminApp.post("/admin/vault/connectors/:id/beneficiaries", async (req, reply) => {
      const { id } = req.params as { id: string };
      const body   = { ...(req.body as object), connectorId: id };
      const parsed = createBeneficiarySchema.safeParse(body);
      if (!parsed.success) {
        throw new ValidationError("Invalid beneficiary data", { errors: parsed.error.errors });
      }
      const beneficiary = await service.addBeneficiary(parsed.data);
      return sendCreated(reply, beneficiary);
    });

    // List saved beneficiaries on a connector
    adminApp.get("/admin/vault/connectors/:id/beneficiaries", async (req, reply) => {
      const { id } = req.params as { id: string };
      return sendSuccess(reply, await service.listBeneficiaries(id));
    });

    // Update a beneficiary
    adminApp.patch("/admin/vault/beneficiaries/:id", async (req, reply) => {
      const { id } = req.params as { id: string };
      const parsed = updateBeneficiarySchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ValidationError("Invalid beneficiary update", { errors: parsed.error.errors });
      }
      return sendSuccess(reply, await service.updateBeneficiary(id, parsed.data));
    });

    // Remove a beneficiary
    adminApp.delete("/admin/vault/beneficiaries/:id", async (req, reply) => {
      const { id } = req.params as { id: string };
      await service.deleteBeneficiary(id);
      return sendSuccess(reply, { deleted: true, id });
    });

    // ── Payouts ────────────────────────────────────────────────
    // Single-destination payout
    adminApp.post("/admin/vault/payout", async (req, reply) => {
      const parsed = vaultPayoutSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ValidationError("Invalid payout data", { errors: parsed.error.errors });
      }
      return sendCreated(reply, await service.payout(parsed.data));
    });

    // Multi-destination fan-out payout (FIXED | PERCENT | BENEFICIARY)
    adminApp.post("/admin/vault/payout/multi", async (req, reply) => {
      const parsed = multiPayoutSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ValidationError("Invalid multi-payout data", { errors: parsed.error.errors });
      }
      return sendCreated(reply, await service.multiPayout(parsed.data));
    });

    // ── Transactions ───────────────────────────────────────────
    adminApp.get("/admin/vault/transactions", async (req, reply) => {
      const query = req.query as Record<string, unknown>;
      const { page, pageSize } = parsePagination(query);
      const result = await service.listTransactions({
        vaultAccountCode: query.vaultAccountCode as string | undefined,
        page,
        pageSize,
      });
      return sendSuccess(reply, result);
    });

  }, { prefix: "" });
}
