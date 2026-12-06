# Wise Bulk Settlement Webhook

This document describes the Wise bulk settlement webhook implementation in PrimeStack Switch.

## Overview

The system now handles Wise's `bulk-settlement#payment-received` webhook (version 4.0.0) to automatically reconcile bulk settlement payments received from Wise.

## Architecture

### Webhook Event Flow

```
Wise API Server
       |
       | POST /wise/bulk-settlement (with X-Signature-SHA256)
       |
       v
PrimeStack Webhook Router
       |
       | Verify signature (RSA-SHA256)
       | Extract settlement data
       |
       v
Webhook Service -> Dispatch internal event
       |
       v
Switch Core Service -> Match settlement batch
       |
       | Create reconciliation record
       | Update settlement status
       |
       v
Database (SettlementBatch + ReconciliationRecord)
```

### Data Model Changes

#### New Webhook Event Type

Added `WISE_BULK_SETTLEMENT_PAYMENT_RECEIVED` to webhook events:

```typescript
// src/modules/webhooks/webhooks.types.ts
export const WEBHOOK_EVENTS = [
  // ... existing events
  "WISE_BULK_SETTLEMENT_PAYMENT_RECEIVED",
] as const;
```

#### New Fields in SettlementBatch

None - uses existing `RECONCILED` status and `closedAt` timestamp.

### Service Methods

#### WebhookService

```typescript
// Handle incoming Wise webhook (external webhook)
async handleWiseBulkSettlementWebhook(payload: WiseBulkSettlementWebhookPayload): Promise<{ status: "ok" }>
```

Processes incoming Wise webhook payload, validates schema version, and dispatches internal event.

#### SwitchCoreService

```typescript
// Handle Wise bulk settlement webhook notification
async handleWiseBulkSettlementPaymentReceived(input: {
  settlementReference: string;
  sourceCurrency: string;
  sourceAmount: number;
  targetAmount: number;
  amountMatched: boolean;
  occurredAt: string;
}): Promise<{
  matched: boolean;
  difference: string;
  status: "MATCHED" | "PARTIAL" | "PENDING";
}>
```

Matches settlement reference with internal records, creates reconciliation record, and updates settlement status.

### API Endpoints

#### Incoming Wise Webhook Endpoint

```
POST /settlement/wise/bulk-settlement
```

**Request Body (Wise v4.0.0 format):**

```json
{
  "schema_version": "4.0.0",
  "subscription_id": "f5b51f77-e14a-433b-9f7c-fc2834ffcff5",
  "event_type": "bulk-settlement#payment-received",
  "sent_at": "2024-04-18T06:36:17.123Z",
  "data": {
    "resource": {
      "settlement_reference": "TPFB1111111",
      "source_currency": "USD",
      "source_amount": -100.50,
      "target_amount": 100.50,
      "amount_matched": true
    },
    "occurred_at": "2024-04-18T06:36:15.789Z"
  }
}
```

**Response (200 OK):**

```json
{
  "matched": true,
  "difference": "0",
  "status": "MATCHED"
}
```

### Webhook Signature Verification

Wise uses RSA-SHA256 to sign webhooks. The signature is sent in the `X-Signature-SHA256` header.

**To verify Wise webhook signatures:**

1. Obtain Wise's public key from their documentation
2. Configure `WISE_WEBHOOK_PUBLIC_KEY` environment variable
3. The system will verify signatures before processing webhooks

**Verification function:**

```typescript
// src/shared/utils/crypto.ts
export function verifyWiseWebhookSignature(
  publicKey: string,
  signature: string,
  body: string,
): boolean
```

### Reconciliation Record

When a Wise webhook is processed:

```typescript
{
  id: string;
  settlementBatchId: string | null;
  source: "WISE_BULK_SETTLEMENT";
  reference: string; // Wise settlement_reference
  expectedAmount: number; // |source_amount|
  actualAmount: number; // |target_amount|
  difference: number;
  status: "MATCHED" | "MISMATCHED" | "RESOLVED";
  notes: string;
  createdAt: DateTime;
  resolvedAt: DateTime | null;
  resolvedBy: string | null;
}
```

### Settlement Status Flow

1. **OPEN** - Batch created, waiting for Wise payment
2. **PROCESSING** - Batch being processed
3. **COMPLETED** - Ledger entries created
4. **RECONCILED** - Wise payment received and matched (only if amount_matched=true and difference=0)

### Configuration

#### Environment Variables

```bash
# Wise webhook configuration
WISE_WEBHOOK_PUBLIC_KEY="-----BEGIN PUBLIC KEY-----\nMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA...\n-----END PUBLIC KEY-----"
WISE_WEBHOOK_SECRET="your-webhook-secret"
```

#### Webhook Subscription Setup

To subscribe to Wise bulk settlement webhooks:

1. Log into Wise Dashboard
2. Navigate to Developer -> Webhooks
3. Add webhook endpoint: `https://your-domain.com/api/v1/settlement/wise/bulk-settlement`
4. Select event: `bulk-settlement#payment-received`
5. Set webhook signature verification (optional)

### Error Handling

The system handles the following cases:

1. **No matching settlement batch** - Creates pending reconciliation record
2. **Amount mismatch** - Logs warning, creates reconciliation record with status=MISMATCHED
3. **Invalid webhook signature** - Returns 400 Bad Request (when signature verification enabled)
4. **Invalid schema version** - Logs warning but processes anyway

### Testing

**Test with curl:**

```bash
curl -X POST http://localhost:9006/api/v1/settlement/wise/bulk-settlement \
  -H "Content-Type: application/json" \
  -H "X-Signature-SHA256: base64-encoded-rsa-sha256-signature" \
  -d '{
    "schema_version": "4.0.0",
    "subscription_id": "test-subscription",
    "event_type": "bulk-settlement#payment-received",
    "sent_at": "2024-04-18T06:36:17.123Z",
    "data": {
      "resource": {
        "settlement_reference": "TPFB1111111",
        "source_currency": "USD",
        "source_amount": -100.50,
        "target_amount": 100.50,
        "amount_matched": true
      },
      "occurred_at": "2024-04-18T06:36:15.789Z"
    }
  }'
```

### Monitoring

**Check reconciliation records:**

```
GET /reconciliation?source=WISE_BULK_SETTLEMENT
```

**Check settlement batches:**

```
GET /settlement/batches?status=RECONCILED
```

### Future Enhancements

1. Add automatic webhook retry on failure
2. Implement Wise webhook signature verification in production
3. Add dashboard UI for reconciliation management
4. Implement automatic dispute resolution workflow
5. Add reconciliation reporting and analytics
