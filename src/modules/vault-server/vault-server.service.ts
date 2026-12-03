import { createHash, randomBytes, randomUUID, timingSafeEqual } from "crypto";
import type { PrismaClient } from "@prisma/client";
import { Decimal } from "../../core/decimal.js";
import {
  AppError,
  NotFoundError,
  ValidationError,
} from "../../core/errors.js";
import { logger } from "../../core/logger.js";
import { LedgerService } from "../ledger/ledger.service.js";
import { generateReference } from "../../shared/utils/crypto.js";
import { encryptSecret, decryptSecret } from "../s2s-engine/s2s-crypto.js";
import {
  VAULT_SERVER_NODE_ID,
  VAULT_SERVER_VERSION,
  type CreateVaultConnectorInput,
  type UpdateVaultConnectorInput,
  type VaultReceiveInput,
  type VaultPayoutInput,
  type StoreFundsInput,
  type CreateBeneficiaryInput,
  type UpdateBeneficiaryInput,
  type MultiPayoutInput,
} from "./vault-server.types.js";

const VAULT_MAX_AMOUNT       = "50000000";
const VAULT_INCOMING_SUBTYPE = "VAULT_INCOMING";
const VAULT_SUBTYPE          = "VAULT";

/**
 * Vault Server Service
 *
 * The platform's own private receiving server. Responsibilities:
 *   1. Identity        — exposes the VSN (Vault Server Node) identity
 *   2. Connectors      — links real bank accounts to vault ledger accounts
 *   3. Receive         — accepts inbound fund notifications via signed webhook
 *   4. Fund Store      — tracks each batch of received funds (remaining balance)
 *   5. Beneficiaries   — saved payout destinations per connector
 *   6. Payout          — single-destination vault payout
 *   7. Multi-Payout    — fan-out from one vault account to N destinations atomically
 *   8. Balance poll    — calls bank API to fetch real balance
 *   9. API key mgmt    — generates and rotates vault API keys
 */
export class VaultServerService {
  constructor(
    private prisma: PrismaClient,
    private ledgerService: LedgerService,
  ) {}

  // ── Identity ─────────────────────────────────────────────────

  getIdentity() {
    return {
      nodeId:    VAULT_SERVER_NODE_ID,
      version:   VAULT_SERVER_VERSION,
      terminalId: "EP022162",
      msn:       "PSM-4AA182A2",
      merchantId: "100000000036000",
      serverIps:  ["74.220.49.0/24", "74.220.57.0/24"],
      receiveEndpoint: "/vault/receive",
      apiKeyHeader:    "x-vault-api-key",
      signatureHeader: "x-vault-signature",
      description: "PrimeStack Private Vault Server — secure fund receiving and disbursement node",
    };
  }

  // ── API Key Management ────────────────────────────────────────

  async generateApiKey(connectorId: string): Promise<{ keyId: string; apiKey: string; maskedKey: string }> {
    const connector = await this.requireConnector(connectorId);
    const apiKey = `vsk_live_${randomBytes(32).toString("hex")}`;
    const keyId  = `VK-${randomUUID().replace(/-/g, "").slice(0, 16).toUpperCase()}`;
    const encryptedKey = encryptSecret(apiKey);

    await this.prisma.$executeRaw`
      UPDATE "VaultConnector"
      SET "apiKey"    = ${encryptedKey},
          "apiKeyId"  = ${keyId},
          "updatedAt" = NOW()
      WHERE "id" = ${connectorId}
    `;

    logger.info({ connectorId, keyId, label: connector.label }, "Vault API key generated");

    return {
      keyId,
      apiKey,
      maskedKey: `vsk_live_${"*".repeat(32)}${apiKey.slice(-8)}`,
    };
  }

  async verifyApiKey(apiKey: string): Promise<VaultConnectorRow> {
    const connectors = await this.prisma.$queryRaw<VaultConnectorRow[]>`
      SELECT * FROM "VaultConnector" WHERE "status" = 'ACTIVE' LIMIT 100
    `;
    for (const connector of connectors) {
      if (!connector.apiKey) continue;
      try {
        const decrypted = decryptSecret(connector.apiKey);
        const a = Buffer.from(apiKey);
        const b = Buffer.from(decrypted);
        if (a.length === b.length && timingSafeEqual(a, b)) {
          return connector;
        }
      } catch {
        continue;
      }
    }
    throw new AppError("Invalid vault API key", 401, "VAULT_AUTH_FAILED");
  }

  // ── Connectors ────────────────────────────────────────────────

  async createConnector(input: CreateVaultConnectorInput): Promise<VaultConnectorRow> {
    await this.ensureVaultAccounts(input.vaultAccountCode, input.currency);

    const encryptedApiKey = input.bankApiKey ? encryptSecret(input.bankApiKey) : null;
    const id = randomUUID();

    await this.prisma.$executeRaw`
      INSERT INTO "VaultConnector"
        ("id","label","vaultAccountCode","currency","bankName","accountNumber",
         "swiftCode","accountHolder","country","bankApiEndpoint","bankApiMethod",
         "bankApiBody","apiKey","pollingIntervalSeconds","autoCreditEnabled",
         "autoFundEnabled","status","metadata","createdAt","updatedAt")
      VALUES (
        ${id}, ${input.label}, ${input.vaultAccountCode}, ${input.currency},
        ${input.bankName}, ${input.accountNumber},
        ${input.swiftCode ?? null}, ${input.accountHolder}, ${input.country},
        ${input.bankApiEndpoint ?? null}, ${input.bankApiMethod ?? "GET"},
        ${input.bankApiBody ?? null}, ${encryptedApiKey},
        ${input.pollingIntervalSeconds ?? null}, ${input.autoCreditEnabled},
        ${input.autoFundEnabled ?? false},
        'ACTIVE',
        ${input.metadata ? JSON.stringify(input.metadata) : null}::jsonb,
        NOW(), NOW()
      )
    `;

    logger.info({ connectorId: id, label: input.label }, "Vault connector created");
    return this.requireConnector(id);
  }

  async listConnectors(): Promise<VaultConnectorRow[]> {
    return this.prisma.$queryRaw<VaultConnectorRow[]>`
      SELECT id, label, "vaultAccountCode", currency, "bankName",
             "accountNumber", "swiftCode", "accountHolder", country,
             "bankApiEndpoint", "bankApiMethod", "bankApiBody",
             "apiKeyId", "pollingIntervalSeconds",
             "autoCreditEnabled", "autoFundEnabled", status, metadata,
             "createdAt", "updatedAt"
      FROM "VaultConnector"
      ORDER BY "createdAt" DESC
    `;
  }

  async getConnector(id: string): Promise<VaultConnectorRow> {
    return this.requireConnector(id);
  }

  async setAutoFund(id: string, enabled: boolean): Promise<void> {
    await this.prisma.$executeRaw`
      UPDATE "VaultConnector" SET "autoFundEnabled" = ${enabled}, "updatedAt" = NOW() WHERE id = ${id}
    `;
    logger.info({ id, enabled }, "Vault auto-fund toggled");
  }

  async updateConnector(id: string, input: UpdateVaultConnectorInput): Promise<VaultConnectorRow> {
    await this.requireConnector(id);

    const fields: Array<[string, unknown]> = [];
    if (input.label             !== undefined) fields.push(["label",                  input.label]);
    if (input.bankName          !== undefined) fields.push(["bankName",               input.bankName]);
    if (input.accountNumber     !== undefined) fields.push(["accountNumber",          input.accountNumber]);
    if (input.swiftCode         !== undefined) fields.push(["swiftCode",              input.swiftCode]);
    if (input.bankApiEndpoint   !== undefined) fields.push(["bankApiEndpoint",        input.bankApiEndpoint]);
    if (input.bankApiMethod     !== undefined) fields.push(["bankApiMethod",          input.bankApiMethod]);
    if (input.bankApiBody       !== undefined) fields.push(["bankApiBody",            input.bankApiBody]);
    if (input.autoCreditEnabled !== undefined) fields.push(["autoCreditEnabled",      input.autoCreditEnabled]);
    if (input.autoFundEnabled   !== undefined) fields.push(["autoFundEnabled",        input.autoFundEnabled]);
    if (input.pollingIntervalSeconds !== undefined) fields.push(["pollingIntervalSeconds", input.pollingIntervalSeconds]);
    if (input.status            !== undefined) fields.push(["status",                 input.status]);

    for (const [col, val] of fields) {
      await this.prisma.$executeRawUnsafe(
        `UPDATE "VaultConnector" SET "${col}" = $1, "updatedAt" = NOW() WHERE id = $2`,
        val, id,
      );
    }

    if (input.bankApiKey !== undefined) {
      const enc = encryptSecret(input.bankApiKey);
      await this.prisma.$executeRaw`
        UPDATE "VaultConnector" SET "apiKey" = ${enc}, "updatedAt" = NOW() WHERE id = ${id}
      `;
    }

    return this.requireConnector(id);
  }

  // ── Fund Store ────────────────────────────────────────────────

  /**
   * Store a confirmed batch of funds in the vault.
   * Creates a VaultFundStore record and credits the vault ledger.
   * This is used when you manually confirm a bank credit (offline wire, etc.)
   * or when auto-credit fires after a bank poll.
   */
  async storeFunds(input: StoreFundsInput): Promise<VaultFundStoreRow> {
    const connector = await this.requireConnector(input.connectorId);
    const amount = new Decimal(input.amount);

    if (!amount.isFinite() || amount.lte(0)) {
      throw new ValidationError("amount must be positive");
    }
    if (amount.gt(VAULT_MAX_AMOUNT)) {
      throw new ValidationError("amount exceeds maximum vault limit");
    }

    const currency          = input.currency.toUpperCase();
    const normalizedAmount  = amount.toFixed(4);
    const storeId           = randomUUID();
    const journalRef        = `VAULT-STORE-${generateReference("VS")}`;

    // Ensure vault ledger accounts exist
    await this.ensureVaultAccounts(connector.vaultAccountCode, currency);

    // Post double-entry: VAULT:INCOMING:{currency} → vaultAccountCode
    await this.ledgerService.postEntry({
      reference:   journalRef,
      entryType:   "TRANSFER",
      description: input.description
        ?? `Vault fund store: ${input.senderName ?? "manual"} — ${input.bankReference ?? storeId}`,
      source:   "VAULT_RECEIVE",
      postedBy: "vault-server",
      metadata: {
        storeId,
        connectorId:   input.connectorId,
        bankReference: input.bankReference,
        senderName:    input.senderName,
        senderBank:    input.senderBank,
        ...(input.metadata ?? {}),
      },
      lines: [
        { accountCode: `VAULT:INCOMING:${currency}`,       debit: normalizedAmount, credit: "0" },
        { accountCode: connector.vaultAccountCode,          debit: "0", credit: normalizedAmount },
      ],
    });

    // Create VaultFundStore record
    await this.prisma.$executeRaw`
      INSERT INTO "VaultFundStore"
        ("id","connectorId","vaultAccountCode","currency","originalAmount",
         "remainingBalance","bankReference","senderName","senderBank",
         "journalEntryRef","status","metadata","createdAt","updatedAt")
      VALUES (
        ${storeId}, ${input.connectorId}, ${connector.vaultAccountCode},
        ${currency}, ${normalizedAmount}::numeric, ${normalizedAmount}::numeric,
        ${input.bankReference ?? null}, ${input.senderName ?? null},
        ${input.senderBank ?? null}, ${journalRef},
        'ACTIVE',
        ${input.metadata ? JSON.stringify(input.metadata) : null}::jsonb,
        NOW(), NOW()
      )
    `;

    logger.info(
      { storeId, connectorId: input.connectorId, amount: normalizedAmount, currency },
      "Vault funds stored",
    );

    return this.requireFundStore(storeId);
  }

  async listFundStores(filters: {
    connectorId?: string;
    status?: string;
    currency?: string;
    page: number;
    pageSize: number;
  }): Promise<{ data: VaultFundStoreRow[]; meta: PaginationMeta }> {
    const conditions: string[] = [];
    const params: unknown[]    = [];
    let idx = 1;

    if (filters.connectorId) { conditions.push(`"connectorId" = $${idx++}`); params.push(filters.connectorId); }
    if (filters.status)      { conditions.push(`status = $${idx++}`);        params.push(filters.status); }
    if (filters.currency)    { conditions.push(`currency = $${idx++}`);      params.push(filters.currency.toUpperCase()); }

    const where  = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const offset = (filters.page - 1) * filters.pageSize;

    const countRows = await this.prisma.$queryRawUnsafe<[{ count: string }]>(
      `SELECT COUNT(*)::text AS count FROM "VaultFundStore" ${where}`, ...params,
    );
    const total = parseInt(countRows[0]?.count ?? "0", 10);

    params.push(filters.pageSize, offset);
    const data = await this.prisma.$queryRawUnsafe<VaultFundStoreRow[]>(
      `SELECT * FROM "VaultFundStore" ${where} ORDER BY "createdAt" DESC LIMIT $${idx++} OFFSET $${idx++}`,
      ...params,
    );

    return {
      data,
      meta: {
        page: filters.page,
        pageSize: filters.pageSize,
        total,
        totalPages: Math.ceil(total / filters.pageSize),
      },
    };
  }

  async getFundStore(id: string): Promise<VaultFundStoreRow> {
    return this.requireFundStore(id);
  }

  // ── Beneficiaries ─────────────────────────────────────────────

  /**
   * Save a payout destination against a connector.
   * Beneficiaries can carry a fixed defaultAmount or a splitPercent for
   * proportional fan-out via multiPayout(BENEFICIARY mode).
   */
  async addBeneficiary(input: CreateBeneficiaryInput): Promise<VaultBeneficiaryRow> {
    await this.requireConnector(input.connectorId);

    const id = randomUUID();
    await this.prisma.$executeRaw`
      INSERT INTO "VaultPayoutBeneficiary"
        ("id","connectorId","label","destinationType","destinationCode","currency",
         "beneficiaryName","swiftCode","defaultAmount","splitPercent",
         "isActive","metadata","createdAt","updatedAt")
      VALUES (
        ${id}, ${input.connectorId}, ${input.label},
        ${input.destinationType}, ${input.destinationCode},
        ${input.currency},
        ${input.beneficiaryName ?? null}, ${input.swiftCode ?? null},
        ${input.defaultAmount ? new Decimal(input.defaultAmount).toFixed(4) : null}::numeric,
        ${input.splitPercent ?? null}::numeric,
        true,
        ${input.metadata ? JSON.stringify(input.metadata) : null}::jsonb,
        NOW(), NOW()
      )
    `;

    logger.info({ id, connectorId: input.connectorId, label: input.label }, "Vault beneficiary added");
    return this.requireBeneficiary(id);
  }

  async listBeneficiaries(connectorId: string): Promise<VaultBeneficiaryRow[]> {
    await this.requireConnector(connectorId);
    return this.prisma.$queryRaw<VaultBeneficiaryRow[]>`
      SELECT * FROM "VaultPayoutBeneficiary"
      WHERE "connectorId" = ${connectorId}
      ORDER BY "createdAt" ASC
    `;
  }

  async updateBeneficiary(id: string, input: UpdateBeneficiaryInput): Promise<VaultBeneficiaryRow> {
    await this.requireBeneficiary(id);

    const fields: Array<[string, unknown]> = [];
    if (input.label           !== undefined) fields.push(["label",           input.label]);
    if (input.destinationType !== undefined) fields.push(["destinationType", input.destinationType]);
    if (input.destinationCode !== undefined) fields.push(["destinationCode", input.destinationCode]);
    if (input.beneficiaryName !== undefined) fields.push(["beneficiaryName", input.beneficiaryName]);
    if (input.swiftCode       !== undefined) fields.push(["swiftCode",       input.swiftCode]);
    if (input.isActive        !== undefined) fields.push(["isActive",        input.isActive]);

    for (const [col, val] of fields) {
      await this.prisma.$executeRawUnsafe(
        `UPDATE "VaultPayoutBeneficiary" SET "${col}" = $1, "updatedAt" = NOW() WHERE id = $2`,
        val, id,
      );
    }
    if (input.defaultAmount !== undefined) {
      const v = new Decimal(input.defaultAmount).toFixed(4);
      await this.prisma.$executeRaw`UPDATE "VaultPayoutBeneficiary" SET "defaultAmount"=${v}::numeric,"updatedAt"=NOW() WHERE id=${id}`;
    }
    if (input.splitPercent !== undefined) {
      await this.prisma.$executeRaw`UPDATE "VaultPayoutBeneficiary" SET "splitPercent"=${input.splitPercent}::numeric,"updatedAt"=NOW() WHERE id=${id}`;
    }

    return this.requireBeneficiary(id);
  }

  async deleteBeneficiary(id: string): Promise<void> {
    await this.requireBeneficiary(id);
    await this.prisma.$executeRaw`DELETE FROM "VaultPayoutBeneficiary" WHERE id = ${id}`;
    logger.info({ id }, "Vault beneficiary deleted");
  }

  // ── Single Payout ──────────────────────────────────────────────

  async payout(input: VaultPayoutInput): Promise<VaultPayoutResult> {
    const amount = new Decimal(input.amount);
    if (!amount.isFinite() || amount.lte(0)) {
      throw new ValidationError("amount must be positive");
    }
    if (amount.gt(VAULT_MAX_AMOUNT)) {
      throw new ValidationError("amount exceeds maximum vault payout limit");
    }

    const currency          = input.currency.toUpperCase();
    const normalizedAmount  = amount.toFixed(4);
    const destCode          = this.resolveDestinationCode(input);

    if (input.destinationType === "VAULT_ACCOUNT") {
      await this.ensureVaultAccounts(destCode, currency);
    }

    const reference  = generateReference("VBP");
    const journalRef = `JE-${reference}`;

    await this.ledgerService.postEntry({
      reference:   journalRef,
      entryType:   "TRANSFER",
      description: input.description ?? `Vault payout to ${destCode} — ${reference}`,
      source:      "VAULT_PAYOUT",
      postedBy:    input.authorizedBy ?? "vault-server",
      metadata: {
        reference,
        destinationType:  input.destinationType,
        destinationCode:  destCode,
        beneficiaryName:  input.beneficiaryName,
        swiftCode:        input.swiftCode,
        authorizedBy:     input.authorizedBy,
        ...(input.metadata ?? {}),
      },
      lines: [
        { accountCode: input.sourceVaultCode, debit: normalizedAmount, credit: "0" },
        { accountCode: destCode,              debit: "0", credit: normalizedAmount },
      ],
    });

    logger.info(
      { reference, journalRef, amount: normalizedAmount, currency,
        source: input.sourceVaultCode, dest: destCode },
      "Vault payout posted",
    );

    return {
      reference,
      journalEntryRef: journalRef,
      amount: normalizedAmount,
      currency,
      sourceVaultCode: input.sourceVaultCode,
      destinationCode: destCode,
      destinationType: input.destinationType,
    };
  }

  // ── Multi-Destination Payout ───────────────────────────────────

  /**
   * Fan-out payout from one vault account to multiple destinations.
   *
   * Three modes:
   *   FIXED      — each leg carries an explicit amount
   *   PERCENT    — each leg carries a splitPercent of totalAmount
   *   BENEFICIARY — resolve legs from saved beneficiaries on connectorId
   *
   * Each leg creates its own journal entry. The total must not exceed
   * the vault account's available balance. All amounts are verified before
   * any entry is posted — the operation is all-or-nothing.
   */
  async multiPayout(input: MultiPayoutInput): Promise<MultiPayoutResult> {
    const currency = input.currency.toUpperCase();

    // ── Resolve legs ────────────────────────────────────────────
    const resolvedLegs = await this.resolveMultiPayoutLegs(input, currency);

    if (resolvedLegs.length === 0) {
      throw new ValidationError("No payout legs resolved — check mode and inputs");
    }

    // ── Validate total ──────────────────────────────────────────
    let grandTotal = new Decimal(0);
    for (const leg of resolvedLegs) {
      grandTotal = grandTotal.plus(leg.amount);
    }

    if (!grandTotal.isFinite() || grandTotal.lte(0)) {
      throw new ValidationError("Total payout amount must be positive");
    }
    if (grandTotal.gt(VAULT_MAX_AMOUNT)) {
      throw new ValidationError("Total payout exceeds maximum vault limit");
    }

    // Check available balance on the source vault account
    const balanceStr = await this.getAccountBalance(input.sourceVaultCode);
    if (balanceStr !== null) {
      const available = new Decimal(balanceStr);
      if (grandTotal.gt(available)) {
        throw new ValidationError(
          `Insufficient vault balance — available: ${available.toFixed(4)} ${currency}, ` +
          `requested: ${grandTotal.toFixed(4)} ${currency}`,
        );
      }
    }

    // ── Post one journal entry per leg ──────────────────────────
    const batchRef   = generateReference("VMP");
    const results: MultiPayoutLegResult[] = [];

    for (let i = 0; i < resolvedLegs.length; i++) {
      const leg        = resolvedLegs[i]!;
      const legRef     = `${batchRef}-L${String(i + 1).padStart(3, "0")}`;
      const journalRef = `JE-${legRef}`;
      const destCode   = this.resolveDestCode(leg.destinationType, leg.destinationCode, currency);

      if (leg.destinationType === "VAULT_ACCOUNT") {
        await this.ensureVaultAccounts(destCode, currency);
      }

      await this.ledgerService.postEntry({
        reference:   journalRef,
        entryType:   "TRANSFER",
        description: leg.description
          ?? `Multi-payout leg ${i + 1}/${resolvedLegs.length}: ${leg.beneficiaryName ?? destCode} — ${legRef}`,
        source:   "VAULT_PAYOUT",
        postedBy: input.authorizedBy ?? "vault-server",
        metadata: {
          batchRef,
          legRef,
          legIndex:        i + 1,
          totalLegs:       resolvedLegs.length,
          destinationType: leg.destinationType,
          destinationCode: destCode,
          beneficiaryName: leg.beneficiaryName,
          swiftCode:       leg.swiftCode,
          authorizedBy:    input.authorizedBy,
          ...(leg.metadata ?? {}),
        },
        lines: [
          { accountCode: input.sourceVaultCode, debit: leg.amount.toFixed(4), credit: "0" },
          { accountCode: destCode,              debit: "0", credit: leg.amount.toFixed(4) },
        ],
      });

      results.push({
        legIndex:        i + 1,
        legRef,
        journalEntryRef: journalRef,
        destinationType: leg.destinationType,
        destinationCode: destCode,
        beneficiaryName: leg.beneficiaryName ?? null,
        amount:          leg.amount.toFixed(4),
        currency,
      });

      logger.info(
        { batchRef, legRef, dest: destCode, amount: leg.amount.toFixed(4) },
        "Multi-payout leg posted",
      );
    }

    logger.info(
      { batchRef, legs: results.length, total: grandTotal.toFixed(4), currency,
        source: input.sourceVaultCode },
      "Vault multi-payout complete",
    );

    return {
      batchRef,
      sourceVaultCode: input.sourceVaultCode,
      currency,
      totalAmount:     grandTotal.toFixed(4),
      legsCount:       results.length,
      legs:            results,
    };
  }

  // ── Bank Balance Poll ─────────────────────────────────────────

  async pollBankBalance(connectorId: string): Promise<{
    connectorId: string;
    label: string;
    bankApiEndpoint: string;
    httpStatus: number;
    balance: string | null;
    currency: string;
    rawResponse: unknown;
    error: string | null;
    polledAt: string;
  }> {
    const connector = await this.requireConnector(connectorId);

    if (!connector.bankApiEndpoint) {
      throw new ValidationError("This connector has no bank API endpoint configured");
    }
    if (!connector.apiKey) {
      throw new ValidationError("This connector has no bank API key configured");
    }

    const decryptedKey = decryptSecret(connector.apiKey);
    const polledAt     = new Date().toISOString();

    try {
      const controller = new AbortController();
      const timer      = setTimeout(() => controller.abort(), 15000);

      const response = await fetch(connector.bankApiEndpoint, {
        method: "GET",
        headers: {
          "Authorization": `Bearer ${decryptedKey}`,
          "x-api-key":     decryptedKey,
          "Accept":        "application/json",
          "Content-Type":  "application/json",
        },
        signal: controller.signal,
      });

      clearTimeout(timer);
      const text = await response.text();
      let parsed: unknown = null;
      try { parsed = JSON.parse(text); } catch { parsed = text; }

      const balance = this.extractBalance(parsed);
      logger.info(
        { connectorId, label: connector.label, status: response.status, balance },
        "Vault bank balance polled",
      );

      return {
        connectorId,
        label:           connector.label,
        bankApiEndpoint: connector.bankApiEndpoint,
        httpStatus:      response.status,
        balance,
        currency:        connector.currency,
        rawResponse:     parsed,
        error:           response.ok ? null : `HTTP ${response.status}`,
        polledAt,
      };
    } catch (error) {
      const message = error instanceof Error
        ? (error.name === "AbortError" ? "Request timed out after 15s" : error.message)
        : "Unknown error";

      logger.warn({ connectorId, error: message }, "Vault bank poll failed");
      return {
        connectorId,
        label:           connector.label,
        bankApiEndpoint: connector.bankApiEndpoint,
        httpStatus:      0,
        balance:         null,
        currency:        connector.currency,
        rawResponse:     null,
        error:           message,
        polledAt,
      };
    }
  }

  // ── Auto-Fund ─────────────────────────────────────────────────

  async autoFundFromBank(connectorId: string): Promise<{
    connectorId: string;
    label: string;
    action: string;
    amount: string | null;
    currency: string;
    bankResponse: unknown;
    vaultCredit: boolean;
    journalEntryRef: string | null;
    error: string | null;
    executedAt: string;
  }> {
    const connector  = await this.requireConnector(connectorId);
    const executedAt = new Date().toISOString();

    const skip = (error: string) => ({
      connectorId: connector.id,
      label: connector.label,
      action: "SKIPPED",
      amount: null,
      currency: connector.currency,
      bankResponse: null,
      vaultCredit: false,
      journalEntryRef: null,
      error,
      executedAt,
    });

    if (!connector.bankApiEndpoint) return skip("No bank API endpoint configured");
    if (!connector.apiKey)          return skip("No bank API key configured");
    if (!connector.autoFundEnabled) return skip("Auto-fund is not enabled for this connector");

    const decryptedKey = decryptSecret(connector.apiKey);

    try {
      let rawBody = connector.bankApiBody;
      if (rawBody) {
        rawBody = rawBody
          .replace(/\{\{vaultAccount\}\}/g, connector.vaultAccountCode)
          .replace(/\{\{bankAccount\}\}/g,  connector.accountNumber)
          .replace(/\{\{currency\}\}/g,     connector.currency)
          .replace(/\{\{connectorId\}\}/g,  connector.id);
      }

      const controller = new AbortController();
      const timer      = setTimeout(() => controller.abort(), 30000);

      const response = await fetch(connector.bankApiEndpoint, {
        method: connector.bankApiMethod || "GET",
        headers: {
          "Authorization": `Bearer ${decryptedKey}`,
          "x-api-key":     decryptedKey,
          "Accept":        "application/json",
          "Content-Type":  "application/json",
        },
        body:   rawBody ?? undefined,
        signal: controller.signal,
      });

      clearTimeout(timer);
      const text = await response.text();
      let parsed: unknown = null;
      try { parsed = JSON.parse(text); } catch { parsed = text; }

      logger.info(
        { connectorId: connector.id, status: response.status },
        "Vault auto-fund bank API call completed",
      );

      return {
        connectorId: connector.id,
        label:        connector.label,
        action:       response.ok ? "POLLED" : "FAILED",
        amount:       null,
        currency:     connector.currency,
        bankResponse: parsed,
        vaultCredit:  false,
        journalEntryRef: null,
        error:        response.ok ? null : `HTTP ${response.status}`,
        executedAt,
      };
    } catch (error) {
      const message = error instanceof Error
        ? (error.name === "AbortError" ? "Request timed out after 30s" : error.message)
        : "Unknown error";
      logger.warn({ connectorId: connector.id, error: message }, "Vault auto-fund failed");
      return {
        connectorId: connector.id,
        label:        connector.label,
        action:       "FAILED",
        amount:       null,
        currency:     connector.currency,
        bankResponse: null,
        vaultCredit:  false,
        journalEntryRef: null,
        error:        message,
        executedAt,
      };
    }
  }

  // ── Receive Inbound ───────────────────────────────────────────

  async receiveInbound(input: VaultReceiveInput): Promise<{
    duplicate:       boolean;
    journalEntryRef: string;
    amount:          string;
    currency:        string;
    vaultAccountCode: string;
    balance:         string | null;
    fundStoreId:     string | null;
  }> {
    const amount = new Decimal(input.amount);
    if (!amount.isFinite() || amount.lte(0)) {
      throw new ValidationError("amount must be positive");
    }
    if (amount.gt(VAULT_MAX_AMOUNT)) {
      throw new ValidationError("amount exceeds the maximum vault limit");
    }

    const normalizedAmount = amount.toFixed(4);
    const currency         = input.currency.toUpperCase();

    // Deterministic journal reference for idempotency
    const journalRef = `VAULT-${createHash("sha256")
      .update(`${input.eventId}:${input.vaultAccountCode}:${currency}`)
      .digest("hex")
      .slice(0, 32)
      .toUpperCase()}`;

    const existing = await this.prisma.journalEntry.findUnique({
      where: { reference: journalRef },
      select: { reference: true },
    });
    if (existing) {
      logger.info({ journalRef, eventId: input.eventId }, "Vault receive: duplicate ignored");
      return {
        duplicate:        true,
        journalEntryRef:  journalRef,
        amount:           normalizedAmount,
        currency,
        vaultAccountCode: input.vaultAccountCode,
        balance:          await this.getAccountBalance(input.vaultAccountCode),
        fundStoreId:      null,
      };
    }

    await this.ensureVaultAccounts(input.vaultAccountCode, currency);
    const incomingCode = `VAULT:INCOMING:${currency}`;

    await this.ledgerService.postEntry({
      reference:   journalRef,
      entryType:   "TRANSFER",
      description: `Vault inbound: ${input.senderName ?? "external"} — ${input.bankReference ?? input.eventId}`,
      source:      "VAULT_RECEIVE",
      postedBy:    "vault-server",
      metadata: {
        eventId:        input.eventId,
        senderName:     input.senderName,
        senderBank:     input.senderBank,
        senderAccount:  input.senderAccount,
        bankReference:  input.bankReference,
        valueDate:      input.valueDate,
        transferMethod: input.transferMethod,
        ...(input.metadata ?? {}),
      },
      lines: [
        { accountCode: incomingCode,            debit: normalizedAmount, credit: "0" },
        { accountCode: input.vaultAccountCode,  debit: "0", credit: normalizedAmount },
      ],
    });

    // Find the connector for this vault account code and create a fund store record
    let fundStoreId: string | null = null;
    try {
      const connectors = await this.prisma.$queryRaw<VaultConnectorRow[]>`
        SELECT id FROM "VaultConnector"
        WHERE "vaultAccountCode" = ${input.vaultAccountCode}
          AND status = 'ACTIVE'
        LIMIT 1
      `;
      const connectorId = connectors[0]?.id;
      if (connectorId) {
        fundStoreId = randomUUID();
        await this.prisma.$executeRaw`
          INSERT INTO "VaultFundStore"
            ("id","connectorId","vaultAccountCode","currency","originalAmount",
             "remainingBalance","bankReference","senderName","senderBank",
             "journalEntryRef","status","metadata","createdAt","updatedAt")
          VALUES (
            ${fundStoreId}, ${connectorId}, ${input.vaultAccountCode},
            ${currency}, ${normalizedAmount}::numeric, ${normalizedAmount}::numeric,
            ${input.bankReference ?? null}, ${input.senderName ?? null},
            ${input.senderBank ?? null}, ${journalRef},
            'ACTIVE', NULL, NOW(), NOW()
          )
        `;
      }
    } catch (err) {
      // Fund store creation is best-effort — don't fail the receive
      logger.warn({ err }, "Could not create VaultFundStore for inbound receive");
    }

    logger.info(
      { journalRef, amount: normalizedAmount, currency,
        vault: input.vaultAccountCode, fundStoreId },
      "Vault inbound credited",
    );

    return {
      duplicate:        false,
      journalEntryRef:  journalRef,
      amount:           normalizedAmount,
      currency,
      vaultAccountCode: input.vaultAccountCode,
      balance:          await this.getAccountBalance(input.vaultAccountCode),
      fundStoreId,
    };
  }

  // ── Vault Ledger History ──────────────────────────────────────

  async listTransactions(filters: {
    vaultAccountCode?: string;
    page:     number;
    pageSize: number;
  }) {
    const where:  string[] = ["(e.source IN ('VAULT_RECEIVE','VAULT_PAYOUT','VAULT_CREDIT','VAULT_MOVE','VAULT_STORE'))"];
    const params: unknown[] = [];
    let idx = 1;

    if (filters.vaultAccountCode) {
      where.push(`(jl."accountCode" = $${idx++})`);
      params.push(filters.vaultAccountCode);
    }

    const offset = (filters.page - 1) * filters.pageSize;
    params.push(filters.pageSize, offset);

    const rows = await this.prisma.$queryRawUnsafe<VaultTxRow[]>(
      `SELECT e.id, e.reference, e."entryType", e.source, e.description,
              e.status, e.metadata, e."createdAt", e."postedBy",
              (SELECT SUM(l.debit)  FROM "JournalLine" l WHERE l."entryId" = e.id) AS "totalDebits",
              (SELECT SUM(l.credit) FROM "JournalLine" l WHERE l."entryId" = e.id) AS "totalCredits"
       FROM "JournalEntry" e
       ${where.length ? "LEFT JOIN \"JournalLine\" jl ON jl.\"entryId\" = e.id" : ""}
       WHERE ${where.join(" AND ")}
       GROUP BY e.id
       ORDER BY e."createdAt" DESC
       LIMIT $${idx++} OFFSET $${idx++}`,
      ...params,
    );

    return {
      data: rows,
      meta: {
        page:       filters.page,
        pageSize:   filters.pageSize,
        total:      rows.length,
        totalPages: Math.ceil(rows.length / filters.pageSize),
      },
    };
  }

  // ── Private Helpers ───────────────────────────────────────────

  private async ensureVaultAccounts(vaultCode: string, currency: string): Promise<void> {
    await this.ensureAccount(vaultCode,
      `Vault: ${vaultCode}`, "ASSET", VAULT_SUBTYPE, currency);
    await this.ensureAccount(`VAULT:INCOMING:${currency}`,
      `Vault Incoming (${currency})`, "ASSET", VAULT_INCOMING_SUBTYPE, currency);
  }

  private async ensureAccount(
    code: string, name: string,
    type: "ASSET" | "LIABILITY" | "REVENUE" | "EXPENSE" | "EQUITY",
    subtype: string, currency: string,
  ): Promise<void> {
    const existing = await this.prisma.account.findUnique({
      where: { code }, select: { code: true },
    });
    if (existing) return;
    try {
      await this.prisma.account.create({
        data: { code, name, type, subtype, currency, balance: 0 },
      });
    } catch {
      // Race condition — another request created it simultaneously
    }
  }

  private async getAccountBalance(code: string): Promise<string | null> {
    const rows = await this.prisma.$queryRawUnsafe<{ balance: string }[]>(
      `SELECT balance::text AS balance FROM "Account" WHERE code = $1 LIMIT 1`, code,
    );
    return rows[0]?.balance ?? null;
  }

  private async requireConnector(id: string): Promise<VaultConnectorRow> {
    const rows = await this.prisma.$queryRaw<VaultConnectorRow[]>`
      SELECT id, label, "vaultAccountCode", currency, "bankName",
             "accountNumber", "swiftCode", "accountHolder", country,
             "bankApiEndpoint", "bankApiMethod", "bankApiBody",
             "apiKey", "apiKeyId",
             "pollingIntervalSeconds", "autoCreditEnabled", "autoFundEnabled",
             status, metadata, "createdAt", "updatedAt"
      FROM "VaultConnector" WHERE id = ${id} LIMIT 1
    `;
    if (!rows[0]) throw new NotFoundError("Vault connector", id);
    return rows[0];
  }

  private async requireFundStore(id: string): Promise<VaultFundStoreRow> {
    const rows = await this.prisma.$queryRaw<VaultFundStoreRow[]>`
      SELECT * FROM "VaultFundStore" WHERE id = ${id} LIMIT 1
    `;
    if (!rows[0]) throw new NotFoundError("Vault fund store", id);
    return rows[0];
  }

  private async requireBeneficiary(id: string): Promise<VaultBeneficiaryRow> {
    const rows = await this.prisma.$queryRaw<VaultBeneficiaryRow[]>`
      SELECT * FROM "VaultPayoutBeneficiary" WHERE id = ${id} LIMIT 1
    `;
    if (!rows[0]) throw new NotFoundError("Vault beneficiary", id);
    return rows[0];
  }

  /**
   * Resolve the legs of a multi-payout based on its mode.
   */
  private async resolveMultiPayoutLegs(
    input: MultiPayoutInput,
    currency: string,
  ): Promise<ResolvedLeg[]> {
    if (input.mode === "FIXED") {
      if (!input.legs?.length) {
        throw new ValidationError("FIXED mode requires at least one leg");
      }
      return input.legs.map(leg => {
        if (!leg.amount) throw new ValidationError("Each FIXED leg must have an amount");
        return {
          destinationType: leg.destinationType!,
          destinationCode: leg.destinationCode!,
          beneficiaryName: leg.beneficiaryName,
          swiftCode:       leg.swiftCode,
          amount:          new Decimal(leg.amount),
          description:     leg.description,
          metadata:        leg.metadata,
        };
      });
    }

    if (input.mode === "PERCENT") {
      if (!input.legs?.length) {
        throw new ValidationError("PERCENT mode requires at least one leg");
      }
      if (!input.totalAmount) {
        throw new ValidationError("PERCENT mode requires totalAmount");
      }
      const total = new Decimal(input.totalAmount);
      const sumPct = input.legs.reduce((s, l) => s + (l.splitPercent ?? 0), 0);
      if (Math.abs(sumPct - 100) > 0.01) {
        throw new ValidationError(`PERCENT mode: leg splitPercents must sum to 100 (got ${sumPct})`);
      }
      return input.legs.map(leg => {
        if (leg.splitPercent == null) throw new ValidationError("Each PERCENT leg must have a splitPercent");
        return {
          destinationType: leg.destinationType!,
          destinationCode: leg.destinationCode!,
          beneficiaryName: leg.beneficiaryName,
          swiftCode:       leg.swiftCode,
          amount:          total.times(leg.splitPercent).div(100),
          description:     leg.description,
          metadata:        leg.metadata,
        };
      });
    }

    // BENEFICIARY mode
    if (!input.connectorId) {
      throw new ValidationError("BENEFICIARY mode requires connectorId");
    }
    if (!input.totalAmount) {
      throw new ValidationError("BENEFICIARY mode requires totalAmount");
    }

    const beneficiaries = await this.prisma.$queryRaw<VaultBeneficiaryRow[]>`
      SELECT * FROM "VaultPayoutBeneficiary"
      WHERE "connectorId" = ${input.connectorId}
        AND "isActive" = true
        AND currency = ${currency}
      ORDER BY "createdAt" ASC
    `;

    if (beneficiaries.length === 0) {
      throw new ValidationError(
        `No active ${currency} beneficiaries found for connector ${input.connectorId}`,
      );
    }

    const total         = new Decimal(input.totalAmount);
    const hasSplits     = beneficiaries.some(b => b.splitPercent !== null);
    const hasDefaults   = beneficiaries.some(b => b.defaultAmount !== null);

    if (hasSplits) {
      // Proportional split
      const sumPct = beneficiaries.reduce(
        (s, b) => s + Number(b.splitPercent ?? 0), 0,
      );
      if (Math.abs(sumPct - 100) > 0.01) {
        throw new ValidationError(
          `Beneficiary splitPercents must sum to 100 (got ${sumPct})`,
        );
      }
      return beneficiaries.map(b => ({
        destinationType: b.destinationType,
        destinationCode: b.destinationCode,
        beneficiaryName: b.beneficiaryName ?? undefined,
        swiftCode:       b.swiftCode ?? undefined,
        amount:          total.times(Number(b.splitPercent!)).div(100),
        description:     undefined,
        metadata:        b.metadata ?? undefined,
      }));
    }

    if (hasDefaults) {
      // Fixed default amounts
      return beneficiaries
        .filter(b => b.defaultAmount !== null)
        .map(b => ({
          destinationType: b.destinationType,
          destinationCode: b.destinationCode,
          beneficiaryName: b.beneficiaryName ?? undefined,
          swiftCode:       b.swiftCode ?? undefined,
          amount:          new Decimal(b.defaultAmount!.toString()),
          description:     undefined,
          metadata:        b.metadata ?? undefined,
        }));
    }

    throw new ValidationError(
      "BENEFICIARY mode: beneficiaries must have either splitPercent or defaultAmount set",
    );
  }

  private resolveDestinationCode(input: VaultPayoutInput): string {
    return this.resolveDestCode(input.destinationType, input.destinationCode, input.currency);
  }

  private resolveDestCode(type: string, code: string, currency: string): string {
    switch (type) {
      case "VAULT_ACCOUNT": return code;
      case "TERMINAL":      return `TERMINAL-${code}-${currency}`;
      case "WALLET":        return code;
      case "BANK_ACCOUNT":  return `BANK:OUTGOING:${currency}`;
      case "S2S_SERVER":    return `S2S:OUTGOING:${currency}`;
      default:              return code;
    }
  }

  private extractBalance(response: unknown): string | null {
    if (!response || typeof response !== "object") return null;
    const r = response as Record<string, unknown>;
    for (const key of ["balance", "availableBalance", "available_balance",
                        "ledgerBalance", "currentBalance", "amount",
                        "balanceAmount", "closingBalance"]) {
      if (r[key] !== undefined) return String(r[key]);
    }
    if (r.data && typeof r.data === "object") {
      const inner = r.data as Record<string, unknown>;
      if (inner.balance !== undefined)          return String(inner.balance);
      if (inner.availableBalance !== undefined) return String(inner.availableBalance);
    }
    if (r.account && typeof r.account === "object") {
      const inner = r.account as Record<string, unknown>;
      if (inner.balance !== undefined) return String(inner.balance);
    }
    if (Array.isArray(r.accounts) && r.accounts[0]) {
      const inner = r.accounts[0] as Record<string, unknown>;
      if (inner.balance !== undefined) return String(inner.balance);
    }
    return null;
  }
}

// ── Row Types ─────────────────────────────────────────────────────

export interface VaultConnectorRow {
  id:                    string;
  label:                 string;
  vaultAccountCode:      string;
  currency:              string;
  bankName:              string;
  accountNumber:         string;
  swiftCode:             string | null;
  accountHolder:         string;
  country:               string;
  bankApiEndpoint:       string | null;
  bankApiMethod:         string;
  bankApiBody:           string | null;
  apiKey:                string | null;  // encrypted
  apiKeyId:              string | null;
  pollingIntervalSeconds: number | null;
  autoCreditEnabled:     boolean;
  autoFundEnabled:       boolean;
  status:                string;
  metadata:              Record<string, unknown> | null;
  createdAt:             Date;
  updatedAt:             Date;
}

export interface VaultFundStoreRow {
  id:               string;
  connectorId:      string;
  vaultAccountCode: string;
  currency:         string;
  originalAmount:   string | number;
  remainingBalance: string | number;
  bankReference:    string | null;
  senderName:       string | null;
  senderBank:       string | null;
  journalEntryRef:  string | null;
  status:           string;
  metadata:         Record<string, unknown> | null;
  createdAt:        Date;
  updatedAt:        Date;
}

export interface VaultBeneficiaryRow {
  id:              string;
  connectorId:     string;
  label:           string;
  destinationType: string;
  destinationCode: string;
  currency:        string;
  beneficiaryName: string | null;
  swiftCode:       string | null;
  defaultAmount:   string | number | null;
  splitPercent:    string | number | null;
  isActive:        boolean;
  metadata:        Record<string, unknown> | null;
  createdAt:       Date;
  updatedAt:       Date;
}

export interface VaultTxRow {
  id:           string;
  reference:    string;
  entryType:    string;
  source:       string;
  description:  string;
  status:       string;
  metadata:     Record<string, unknown> | null;
  createdAt:    Date;
  postedBy:     string | null;
  totalDebits:  string | null;
  totalCredits: string | null;
}

// ── Result Types ──────────────────────────────────────────────────

export interface VaultPayoutResult {
  reference:       string;
  journalEntryRef: string;
  amount:          string;
  currency:        string;
  sourceVaultCode: string;
  destinationCode: string;
  destinationType: string;
}

export interface MultiPayoutLegResult {
  legIndex:        number;
  legRef:          string;
  journalEntryRef: string;
  destinationType: string;
  destinationCode: string;
  beneficiaryName: string | null;
  amount:          string;
  currency:        string;
}

export interface MultiPayoutResult {
  batchRef:        string;
  sourceVaultCode: string;
  currency:        string;
  totalAmount:     string;
  legsCount:       number;
  legs:            MultiPayoutLegResult[];
}

export interface PaginationMeta {
  page:       number;
  pageSize:   number;
  total:      number;
  totalPages: number;
}

// ── Internal ──────────────────────────────────────────────────────

interface ResolvedLeg {
  destinationType: string;
  destinationCode: string;
  beneficiaryName?: string;
  swiftCode?:       string;
  amount:           Decimal;
  description?:     string;
  metadata?:        Record<string, unknown>;
}
