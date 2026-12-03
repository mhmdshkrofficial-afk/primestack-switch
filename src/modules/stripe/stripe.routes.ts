import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { config } from "../../config/index.js";
import { sendCreated, sendSuccess } from "../../shared/utils/response.js";
import { ForbiddenError, ValidationError } from "../../core/errors.js";
import { logger } from "../../core/logger.js";
import { StripeService } from "./stripe.service.js";
import { createSepaIntentSchema } from "./stripe.types.js";
import { sepaCollectionPage } from "./stripe-sepa.page.js";

/**
 * Stripe Routes
 *
 * Public:
 *   GET  /stripe/sepa                  — SEPA collection page (HTML)
 *   POST /stripe/sepa/create-intent    — create PaymentIntent (called by the page)
 *   POST /stripe/webhook               — Stripe event delivery (signed)
 *
 * Admin (JWT):
 *   GET  /admin/stripe/config          — configuration status
 *   GET  /admin/stripe/payments        — recent payments
 */
export function registerStripeRoutes(
  app: FastifyInstance,
  service: StripeService,
): void {

  // ── SEPA Collection Page ─────────────────────────────────────
  app.get("/stripe/sepa", async (_req: FastifyRequest, reply: FastifyReply) => {
    return reply
      .type("text/html; charset=utf-8")
      .header("Cache-Control", "no-store")
      .send(sepaCollectionPage());
  });

  // ── Create PaymentIntent ─────────────────────────────────────
  app.post("/stripe/sepa/create-intent", async (req: FastifyRequest, reply: FastifyReply) => {
    const parsed = createSepaIntentSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ValidationError("Invalid SEPA payment data", { errors: parsed.error.errors });
    }
    const result = await service.createSepaIntent(parsed.data);
    return sendCreated(reply, result);
  });

  // ── Stripe Webhook ───────────────────────────────────────────
  // Stripe signs the raw body — must receive it as a Buffer before parsing.
  app.register(async (stripeScope) => {
    stripeScope.addContentTypeParser(
      "application/json",
      { parseAs: "buffer" },
      (_req, body, done) => {
        try { done(null, JSON.parse((body as Buffer).toString("utf8"))); }
        catch (err) { done(err as Error, undefined); }
        ((_req as FastifyRequest & { rawBody?: Buffer }).rawBody) = body as Buffer;
      },
    );

    stripeScope.post(
      "/stripe/webhook",
      { config: { rateLimit: { max: 300, timeWindow: "1 minute" } } },
      async (req: FastifyRequest, reply: FastifyReply) => {
        const rawBody   = (req as FastifyRequest & { rawBody?: Buffer }).rawBody;
        const signature = req.headers["stripe-signature"] as string | undefined;

        if (!rawBody)   throw new ValidationError("Missing request body");
        if (!signature) throw new ValidationError("Missing Stripe-Signature header");

        const result = await service.handleWebhook(rawBody, signature);

        logger.info(
          { eventType: result.eventType, handled: result.handled, amount: result.amount },
          "Stripe webhook processed",
        );

        return reply.status(200).send({
          received:        true,
          handled:         result.handled,
          eventType:       result.eventType,
          journalEntryRef: result.journalEntryRef ?? null,
          message:         result.message,
        });
      },
    );
  });

  // ── Admin routes (JWT) ───────────────────────────────────────
  app.register(async (adminApp) => {
    adminApp.addHook("preHandler", async (request, reply) => {
      await adminApp.authenticate(request, reply);
      const role = (request.user as { role?: string } | undefined)?.role;
      if (!role || !["SUPER_ADMIN", "ADMIN", "OPERATOR", "REVIEWER", "READONLY"].includes(role)) {
        throw new ForbiddenError("Your admin role cannot access Stripe management");
      }
    });

    adminApp.get("/admin/stripe/config", async (_req, reply) => {
      return sendSuccess(reply, {
        configured:          Boolean(config.stripe.secretKey),
        publishableKey:      config.stripe.publishableKey
          ? `${config.stripe.publishableKey.slice(0, 12)}...`
          : null,
        webhookConfigured:   Boolean(config.stripe.webhookSecret),
        currency:            config.stripe.currency,
        statementDescriptor: config.stripe.statementDescriptor,
        destinationAccount:  config.stripe.destinationAccount,
        receivingAccount: {
          name: config.stripe.receivingName,
          iban: "DE96 2022 0800 0029 3844 95",
          bic:  config.stripe.receivingBic,
          bank: config.stripe.receivingBank,
        },
        collectionUrl:  "/stripe/sepa",
        webhookUrl:     "/stripe/webhook",
      });
    });

    adminApp.get("/admin/stripe/payments", async (req, reply) => {
      const query = req.query as { limit?: string };
      const limit = Math.min(parseInt(query.limit ?? "20", 10), 100);
      const payments = await service.listRecentPayments(limit);
      return sendSuccess(reply, { payments, count: payments.length });
    });
  }, { prefix: "" });
}
