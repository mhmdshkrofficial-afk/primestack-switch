import { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { ValidationError } from "../../core/errors.js";
import { parsePagination, sendCreated, sendNoContent, sendPaginated, sendSuccess } from "../../shared/utils/response.js";
import { WebhookService } from "./webhooks.service.js";
import type { WebhookEventName } from "./webhooks.types.js";
import { logger } from "../../core/logger.js";

/**
 * Webhook orchestration routes.
 * Base path: /webhooks
 */
export function registerWebhookRoutes(app: FastifyInstance, service: WebhookService): void {
  /** Event names a subscriber can register for. */
  app.get("/webhooks/events", async (_request: FastifyRequest, reply: FastifyReply) =>
    sendSuccess(reply, service.describeEvents()),
  );

  /** Create a subscription — the signing secret is returned once. */
  app.post("/webhooks/subscriptions", async (request: FastifyRequest, reply: FastifyReply) => {
    const body = (request.body ?? {}) as Record<string, unknown>;
    if (typeof body.callbackUrl !== "string") throw new ValidationError("callbackUrl is required");
    if (!Array.isArray(body.eventNames)) throw new ValidationError("eventNames must be an array");

    const created = await service.createSubscription({
      callbackUrl: body.callbackUrl,
      eventNames: body.eventNames as string[],
      ownerType: typeof body.ownerType === "string" ? body.ownerType : undefined,
      merchantId: typeof body.merchantId === "string" ? body.merchantId : undefined,
      description: typeof body.description === "string" ? body.description : undefined,
      maxAttempts: typeof body.maxAttempts === "number" ? body.maxAttempts : undefined,
      secret: typeof body.secret === "string" ? body.secret : undefined,
    });
    return sendCreated(reply, created);
  });

  /** List subscriptions (secrets masked). */
  app.get("/webhooks/subscriptions", async (request: FastifyRequest, reply: FastifyReply) => {
    const query = request.query as Record<string, unknown>;
    const { page, pageSize } = parsePagination(query);
    const result = await service.listSubscriptions({
      merchantId: query.merchantId as string | undefined,
      eventName: query.eventName as string | undefined,
      active: query.active === undefined ? undefined : String(query.active) !== "false",
      page,
      pageSize,
    });
    return sendPaginated(reply, result.data, result.meta);
  });

  app.get("/webhooks/subscriptions/:id", async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    return sendSuccess(reply, await service.getSubscription(id));
  });

  app.patch("/webhooks/subscriptions/:id", async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const body = (request.body ?? {}) as Record<string, unknown>;
    const updated = await service.updateSubscription(id, {
      callbackUrl: typeof body.callbackUrl === "string" ? body.callbackUrl : undefined,
      eventNames: Array.isArray(body.eventNames) ? (body.eventNames as string[]) : undefined,
      description: typeof body.description === "string" ? body.description : undefined,
      active: typeof body.active === "boolean" ? body.active : undefined,
      maxAttempts: typeof body.maxAttempts === "number" ? body.maxAttempts : undefined,
    });
    return sendSuccess(reply, updated);
  });

  app.post("/webhooks/subscriptions/:id/rotate-secret", async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    return sendSuccess(reply, await service.rotateSecret(id));
  });

  app.delete("/webhooks/subscriptions/:id", async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    await service.deleteSubscription(id);
    return sendNoContent(reply);
  });

  /** Fan an event out to every matching subscriber. */
  app.post("/webhooks/dispatch", async (request: FastifyRequest, reply: FastifyReply) => {
    const body = (request.body ?? {}) as Record<string, unknown>;
    if (typeof body.eventName !== "string") throw new ValidationError("eventName is required");

    const result = await service.dispatch({
      eventName: body.eventName as WebhookEventName,
      reference: typeof body.reference === "string" ? body.reference : undefined,
      payload: isRecord(body.payload) ? body.payload : undefined,
      eventId: typeof body.eventId === "string" ? body.eventId : undefined,
    });
    return sendCreated(reply, result);
  });

  /** Delivery history. */
  app.get("/webhooks/deliveries", async (request: FastifyRequest, reply: FastifyReply) => {
    const query = request.query as Record<string, unknown>;
    const { page, pageSize } = parsePagination(query);
    const result = await service.listDeliveries({
      subscriptionId: query.subscriptionId as string | undefined,
      eventName: query.eventName as string | undefined,
      status: query.status as string | undefined,
      reference: query.reference as string | undefined,
      page,
      pageSize,
    });
    return sendPaginated(reply, result.data, result.meta);
  });

  app.get("/webhooks/deliveries/:id", async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    return sendSuccess(reply, await service.getDelivery(id));
  });

  /** Manually re-attempt one delivery. */
  app.post("/webhooks/deliveries/:id/retry", async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    return sendSuccess(reply, await service.attemptDelivery(id));
  });

  /** Run the retry worker once for every delivery that is due. */
  app.post("/webhooks/deliveries/deliver-pending", async (_request: FastifyRequest, reply: FastifyReply) =>
    sendSuccess(reply, await service.deliverPending()),
  );

  // ── Wise Bulk Settlement Webhook (Incoming from Wise) ──────────────────────────────────

  /**
   * Endpoint to receive Wise bulk settlement webhooks.
   * 
   * Wise sends bulk-settlement#payment-received webhooks to this endpoint.
   * The request body contains Wise's webhook payload (v4.0.0).
   * 
   * You must verify the `X-Signature-SHA256` header using Wise's public key
   * before processing the webhook.
   */
  app.post("/wise/bulk-settlement", async (request: FastifyRequest, reply: FastifyReply) => {
    const body = request.body as Record<string, unknown>;

    // Validate required fields
    if (typeof body !== "object" || body === null) {
      throw new ValidationError("Request body is required");
    }

    const data = body.data as Record<string, unknown>;
    const resource = data?.resource as Record<string, unknown>;

    if (typeof resource?.settlement_reference !== "string") {
      throw new ValidationError("data.resource.settlement_reference is required");
    }
    if (typeof resource?.source_currency !== "string") {
      throw new ValidationError("data.resource.source_currency is required");
    }
    if (typeof resource?.source_amount !== "number") {
      throw new ValidationError("data.resource.source_amount is required");
    }
    if (typeof resource?.target_amount !== "number") {
      throw new ValidationError("data.resource.target_amount is required");
    }
    if (typeof resource?.amount_matched !== "boolean") {
      throw new ValidationError("data.resource.amount_matched is required");
    }
    if (typeof data?.occurred_at !== "string") {
      throw new ValidationError("data.occurred_at is required");
    }

    // Verify Wise webhook signature (using Wise's public key)
    // TODO: Configure Wise public key in your environment
    const wisePublicKey = process.env.WISE_WEBHOOK_PUBLIC_KEY;
    if (!wisePublicKey) {
      logger.warn("WISE_WEBHOOK_PUBLIC_KEY not configured - webhook signature verification disabled");
    }

    const signature = request.headers["x-signature-sha256"];
    if (!signature) {
      logger.warn("Missing X-Signature-SHA256 header - webhook may be unauthenticated");
      // Continue processing but log warning
    }

    // Here you would verify the signature using crypto.verifyWiseWebhookSignature()
    // const rawBody = request.raw.body; // Get raw body string
    // const isValid = verifyWiseWebhookSignature(wisePublicKey, String(signature), rawBody);
    // if (!isValid) {
    //   throw new ValidationError("Invalid Wise webhook signature");
    // }

    // For now, log the incoming webhook and return success
    logger.info(
      {
        event_type: body.event_type,
        schema_version: body.schema_version,
        settlement_reference: resource.settlement_reference,
        source_currency: resource.source_currency,
        source_amount: resource.source_amount,
        target_amount: resource.target_amount,
        amount_matched: resource.amount_matched,
      },
      "Wise bulk settlement webhook received",
    );

    // Return success immediately to acknowledge receipt
    return sendSuccess(reply, { status: "ok" });
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
