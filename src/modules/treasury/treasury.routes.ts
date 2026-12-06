import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import { TreasuryService } from "./treasury.service.js";
import { sendSuccess, sendCreated } from "../../shared/utils/response.js";
import { ValidationError } from "../../core/errors.js";
import { renderTreasuryDashboard } from "./treasury-dashboard.js";

/**
 * Treasury REST routes.
 * Base path: /treasury
 *
 * Connection config (admin JWT required):
 *   POST   /treasury/connection          — save/update endpoint URL, API key, secret key, public key
 *   GET    /treasury/connection          — get masked config
 *   POST   /treasury/connection/ping     — probe the configured endpoint
 *
 * Dashboard (admin JWT required):
 *   GET    /treasury/dashboard           — HTML management UI
 *
 * Float / liquidity / reserves (admin JWT required):
 *   POST   /treasury/float               — create float account
 *   GET    /treasury/float               — list float accounts
 *   GET    /treasury/float/:id           — get float account
 *   GET    /treasury/float/check/low-balance — low balance check
 *   POST   /treasury/liquidity           — create liquidity pool
 *   GET    /treasury/liquidity           — list liquidity pools
 *   GET    /treasury/liquidity/:id       — get liquidity pool
 *   PATCH  /treasury/liquidity/:id       — update liquidity
 *   POST   /treasury/reserves            — create reserve account
 *   GET    /treasury/reserves            — list reserve accounts
 *   GET    /treasury/reserves/:id        — get reserve account
 */

const saveConnectionSchema = z.object({
  endpointUrl: z.string().url("endpointUrl must be a valid HTTPS URL").refine(
    (v) => v.startsWith("https://"),
    "endpointUrl must start with https://",
  ),
  apiKey:    z.string().min(8,  "apiKey must be at least 8 characters").max(512),
  secretKey: z.string().min(16, "secretKey must be at least 16 characters").max(512),
  publicKey: z.string().max(8192).optional(),
});

export function registerTreasuryRoutes(
  app: FastifyInstance,
  treasuryService: TreasuryService,
): void {

  // ── Dashboard ────────────────────────────────────

  app.get(
    "/treasury/dashboard",
    { preHandler: app.authenticate },
    async (_request: FastifyRequest, reply: FastifyReply) => {
      const conn = await treasuryService.getTreasuryConnection();
      return reply
        .type("text/html; charset=utf-8")
        .header("Cache-Control", "no-store")
        .send(renderTreasuryDashboard(conn));
    },
  );

  // ── Connection Config ────────────────────────────

  app.post(
    "/treasury/connection",
    { preHandler: app.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user as { role?: string } | undefined;
      if (!user?.role || !["SUPER_ADMIN", "ADMIN"].includes(user.role)) {
        throw new ValidationError("Only SUPER_ADMIN or ADMIN may configure the treasury connection");
      }
      const parsed = saveConnectionSchema.safeParse(request.body);
      if (!parsed.success) {
        throw new ValidationError("Invalid treasury connection data", { errors: parsed.error.errors });
      }
      const conn = await treasuryService.saveTreasuryConnection(parsed.data);
      return sendCreated(reply, conn);
    },
  );

  app.get(
    "/treasury/connection",
    { preHandler: app.authenticate },
    async (_request: FastifyRequest, reply: FastifyReply) => {
      const conn = await treasuryService.getTreasuryConnection();
      return sendSuccess(reply, conn ?? { configured: false });
    },
  );

  app.post(
    "/treasury/connection/ping",
    { preHandler: app.authenticate },
    async (_request: FastifyRequest, reply: FastifyReply) => {
      const result = await treasuryService.pingTreasuryConnection();
      return sendSuccess(reply, result);
    },
  );

  // ── Float ────────────────────────────────────────

  app.post("/treasury/float", { preHandler: app.authenticate }, async (request: FastifyRequest, reply: FastifyReply) => {
    const body = request.body as Record<string, unknown>;
    if (!body?.name || !body?.currency) {
      throw new ValidationError("name and currency are required");
    }
    const float = await treasuryService.createFloatAccount(body as never);
    return sendCreated(reply, float);
  });

  app.get("/treasury/float", { preHandler: app.authenticate }, async (request: FastifyRequest, reply: FastifyReply) => {
    const query = request.query as Record<string, unknown>;
    const floats = await treasuryService.listFloatAccounts(query.currency as string | undefined);
    return sendSuccess(reply, floats);
  });

  app.get("/treasury/float/:id", { preHandler: app.authenticate }, async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const float = await treasuryService.getFloatAccount(id);
    return sendSuccess(reply, float);
  });

  app.get("/treasury/float/check/low-balance", { preHandler: app.authenticate }, async (_request: FastifyRequest, reply: FastifyReply) => {
    const lowBalances = await treasuryService.checkLowBalance();
    return sendSuccess(reply, lowBalances);
  });

  // ── Liquidity ────────────────────────────────────

  app.post("/treasury/liquidity", { preHandler: app.authenticate }, async (request: FastifyRequest, reply: FastifyReply) => {
    const body = request.body as Record<string, unknown>;
    if (!body?.name || !body?.currency || !body?.totalLiquidity) {
      throw new ValidationError("name, currency, and totalLiquidity are required");
    }
    const pool = await treasuryService.createLiquidityPool(body as never);
    return sendCreated(reply, pool);
  });

  app.get("/treasury/liquidity", { preHandler: app.authenticate }, async (request: FastifyRequest, reply: FastifyReply) => {
    const query = request.query as Record<string, unknown>;
    const pools = await treasuryService.listLiquidityPools(query.currency as string | undefined);
    return sendSuccess(reply, pools);
  });

  app.get("/treasury/liquidity/:id", { preHandler: app.authenticate }, async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const pool = await treasuryService.getLiquidityPool(id);
    return sendSuccess(reply, pool);
  });

  app.patch("/treasury/liquidity/:id", { preHandler: app.authenticate }, async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const body = request.body as { totalLiquidity?: string; reservedLiquidity?: string };
    const pool = await treasuryService.updateLiquidity(id, body);
    return sendSuccess(reply, pool);
  });

  // ── Reserves ────────────────────────────────────

  app.post("/treasury/reserves", { preHandler: app.authenticate }, async (request: FastifyRequest, reply: FastifyReply) => {
    const body = request.body as Record<string, unknown>;
    if (!body?.name || !body?.type || !body?.currency) {
      throw new ValidationError("name, type, and currency are required");
    }
    const reserve = await treasuryService.createReserveAccount(body as never);
    return sendCreated(reply, reserve);
  });

  app.get("/treasury/reserves", { preHandler: app.authenticate }, async (request: FastifyRequest, reply: FastifyReply) => {
    const query = request.query as Record<string, unknown>;
    const reserves = await treasuryService.listReserveAccounts(query.type as string | undefined);
    return sendSuccess(reply, reserves);
  });

  app.get("/treasury/reserves/:id", { preHandler: app.authenticate }, async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const reserve = await treasuryService.getReserveAccount(id);
    return sendSuccess(reply, reserve);
  });
}
