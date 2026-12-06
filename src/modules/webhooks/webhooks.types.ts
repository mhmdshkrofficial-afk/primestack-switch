/**
 * Webhook orchestration types.
 *
 * Merchants (and internal owners) subscribe to platform events. Every delivery
 * is HMAC-signed so the receiver can verify authenticity, and is retried with
 * exponential backoff until it succeeds or the attempt budget runs out.
 */

export const WEBHOOK_EVENTS = [
  "PAYMENT_RECEIVED",
  "PAYMENT_VALIDATED",
  "PAYMENT_POSTED",
  "PAYMENT_COMPLETED",
  "PAYMENT_SETTLED",
  "PAYMENT_REJECTED",
  "PAYMENT_FAILED",
  "AML_ALERT",
  "FRAUD_ALERT",
  "WISE_BULK_SETTLEMENT_PAYMENT_RECEIVED",
] as const;

export type WebhookEventName = (typeof WEBHOOK_EVENTS)[number];

/** The JSON body POSTed to a subscriber's callback URL. */
export interface WebhookPayload {
  event: WebhookEventName;
  eventId: string;
  reference: string | null;
  occurredAt: string;
  data: unknown;
}

/** Wise bulk settlement webhook payload (external Wise webhook format) */
export interface WiseBulkSettlementWebhookPayload {
  schema_version: string;
  subscription_id: string;
  event_type: string;
  sent_at: string;
  data: {
    resource: {
      settlement_reference: string;
      source_currency: string;
      source_amount: number;
      target_amount: number;
      amount_matched: boolean;
    };
    occurred_at: string;
  };
}

/** A subscription as returned to callers — never includes the signing secret. */
export interface PublicWebhookSubscription {
  id: string;
  ownerType: string;
  merchantId: string | null;
  eventNames: string[];
  callbackUrl: string;
  description: string | null;
  secretLast4: string;
  active: boolean;
  maxAttempts: number;
  lastDeliveryAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export type WebhookDeliveryStatus = "PENDING" | "DELIVERED" | "FAILED" | "EXHAUSTED";

/** Wise Bulk Settlement Webhook Data (v4.0.0) */
export interface WiseBulkSettlementPaymentReceivedData {
  schema_version: "4.0.0";
  subscription_id: string;
  event_type: "bulk-settlement#payment-received";
  sent_at: string;
  data: {
    resource: {
      settlement_reference: string;
      source_currency: string;
      source_amount: number;
      target_amount: number;
      amount_matched: boolean;
    };
    occurred_at: string;
  };
}

/** Injectable HTTP client so delivery can be tested without real network calls. */
export type FetchLike = (
  url: string,
  init: {
    method: string;
    headers: Record<string, string>;
    body: string;
    signal?: AbortSignal;
  },
) => Promise<{ status: number; text(): Promise<string> }>;
