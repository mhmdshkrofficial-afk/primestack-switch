import { z } from "zod";

/**
 * Vault Server Module — Type Definitions
 *
 * The Vault Server is the platform's own private receiving server.
 * It has a unique identity (VSN), generates API keys per connected
 * bank account, holds received funds in a Fund Store, and can fan-out
 * payouts to any number of destinations (banks, wallets, servers, terminals).
 */

// ── Vault Server Identity ────────────────────────────────────────

export const VAULT_SERVER_NODE_ID = "VSN-EP022162-PRIMESTACK";
export const VAULT_SERVER_VERSION = "1.0.0";

// ── Bank Connector ───────────────────────────────────────────────

/**
 * A bank connector links one of your real bank accounts to the vault.
 * When configured, the vault server polls the bank API and auto-credits
 * the vault ledger when new funds arrive. All received funds are tracked
 * in VaultFundStore records so you always know what is held and available.
 */
export const createVaultConnectorSchema = z.object({
  /** Human label — e.g. "Louis Calten USA — JPMorgan Chase" */
  label:            z.string().min(1).max(200),
  /** Which vault ledger account to credit — e.g. VAULT:LOUIS-CALTEN:USD */
  vaultAccountCode: z.string().min(1).max(100),
  /** Currency of this bank account */
  currency:         z.string().regex(/^[A-Z]{3}$/).default("USD"),
  /** Bank name for display */
  bankName:         z.string().min(1).max(200),
  /** Bank account number or IBAN */
  accountNumber:    z.string().min(1).max(100),
  /** SWIFT / BIC */
  swiftCode:        z.string().max(20).optional(),
  /** Account holder name */
  accountHolder:    z.string().min(1).max(200),
  /** Country code */
  country:          z.string().length(2).default("US"),
  /**
   * Bank API endpoint URL — the URL your bank provides to check balance
   * or receive webhook notifications.
   */
  bankApiEndpoint:  z.string().url().optional(),
  /**
   * Bank API key — encrypted at rest, never returned in responses.
   */
  bankApiKey:       z.string().min(8).max(500).optional(),
  /**
   * Bank API method — GET (balance check) or POST (fund movement)
   */
  bankApiMethod:    z.enum(["GET", "POST"]).default("GET"),
  /**
   * Bank API request body — JSON template for fund movement requests.
   * Supports placeholders: {{vaultAccount}}, {{bankAccount}}, {{currency}}, {{connectorId}}
   */
  bankApiBody:      z.string().optional(),
  /**
   * Polling interval in seconds (minimum 60).
   */
  pollingIntervalSeconds: z.number().int().min(60).max(86400).optional(),
  /** Whether auto-credit is enabled for this connector */
  autoCreditEnabled: z.boolean().default(false),
  /** Whether to automatically pull funds from bank when balance increases */
  autoFundEnabled: z.boolean().default(false),
  metadata:         z.record(z.unknown()).optional(),
});

export const updateVaultConnectorSchema = createVaultConnectorSchema.partial().extend({
  status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED"]).optional(),
});

export type CreateVaultConnectorInput = z.infer<typeof createVaultConnectorSchema>;
export type UpdateVaultConnectorInput = z.infer<typeof updateVaultConnectorSchema>;

// ── Vault Receive ────────────────────────────────────────────────

/**
 * Payload sent to POST /vault/receive by an external system
 * (bank webhook, payment processor, or another private server).
 * Each successful receive creates a VaultFundStore entry so the funds
 * are tracked and available for single or multi-destination payout.
 */
export const vaultReceiveSchema = z.object({
  /** Unique event ID from the sender — used for idempotency */
  eventId:          z.string().min(8).max(128),
  /** Amount received */
  amount:           z.union([z.string(), z.number()]).transform(String),
  /** Currency */
  currency:         z.string().regex(/^[A-Za-z]{3}$/).transform(s => s.toUpperCase()),
  /** Vault account to credit — e.g. VAULT:LOUIS-CALTEN:USD */
  vaultAccountCode: z.string().min(1).max(100),
  /** Name of the sender */
  senderName:       z.string().max(255).optional(),
  /** Sender bank or institution */
  senderBank:       z.string().max(255).optional(),
  /** Sender account reference */
  senderAccount:    z.string().max(128).optional(),
  /** Bank reference / wire reference */
  bankReference:    z.string().max(128).optional(),
  /** Value date ISO string */
  valueDate:        z.string().datetime().optional(),
  /** Transfer method */
  transferMethod:   z.string().max(50).optional(),
  metadata:         z.record(z.unknown()).optional(),
}).strict();

export type VaultReceiveInput = z.infer<typeof vaultReceiveSchema>;

// ── Fund Store ───────────────────────────────────────────────────

/**
 * Manually store a batch of funds in the vault (e.g. after confirming
 * a bank credit offline). Creates a VaultFundStore record and credits
 * the vault ledger account.
 */
export const storeFundsSchema = z.object({
  connectorId:      z.string().uuid("connectorId must be a valid UUID"),
  amount:           z.union([z.string(), z.number()]).transform(String),
  currency:         z.string().regex(/^[A-Za-z]{3}$/).transform(s => s.toUpperCase()),
  bankReference:    z.string().max(128).optional(),
  senderName:       z.string().max(255).optional(),
  senderBank:       z.string().max(255).optional(),
  description:      z.string().max(500).optional(),
  metadata:         z.record(z.unknown()).optional(),
});

export type StoreFundsInput = z.infer<typeof storeFundsSchema>;

// ── Payout Beneficiary ────────────────────────────────────────────

/**
 * A saved payout destination attached to a vault connector.
 * Used for recurring or fan-out payouts.
 */
export const createBeneficiarySchema = z.object({
  connectorId:     z.string().uuid(),
  label:           z.string().min(1).max(200),
  destinationType: z.enum(["BANK_ACCOUNT", "VAULT_ACCOUNT", "S2S_SERVER", "TERMINAL", "WALLET"]),
  destinationCode: z.string().min(1).max(200),
  currency:        z.string().regex(/^[A-Za-z]{3}$/).transform(s => s.toUpperCase()),
  beneficiaryName: z.string().max(255).optional(),
  swiftCode:       z.string().max(20).optional(),
  /** Fixed default amount for this destination */
  defaultAmount:   z.union([z.string(), z.number()]).transform(String).optional(),
  /** Percentage of total to route here (0–100). Used in proportional fan-out. */
  splitPercent:    z.number().min(0).max(100).optional(),
  metadata:        z.record(z.unknown()).optional(),
});

export const updateBeneficiarySchema = createBeneficiarySchema.omit({ connectorId: true }).partial().extend({
  isActive: z.boolean().optional(),
});

export type CreateBeneficiaryInput   = z.infer<typeof createBeneficiarySchema>;
export type UpdateBeneficiaryInput   = z.infer<typeof updateBeneficiarySchema>;

// ── Vault Payout ─────────────────────────────────────────────────

export const vaultPayoutSchema = z.object({
  /** Source vault account */
  sourceVaultCode:   z.string().min(1).max(100),
  /** Amount */
  amount:            z.union([z.string(), z.number()]).transform(String),
  /** Currency */
  currency:          z.string().regex(/^[A-Za-z]{3}$/).transform(s => s.toUpperCase()),
  /** Destination type */
  destinationType:   z.enum(["BANK_ACCOUNT", "VAULT_ACCOUNT", "S2S_SERVER", "TERMINAL", "WALLET"]),
  /** Destination code / account */
  destinationCode:   z.string().min(1).max(200),
  /** Beneficiary name */
  beneficiaryName:   z.string().max(255).optional(),
  /** SWIFT / BIC for bank payouts */
  swiftCode:         z.string().max(20).optional(),
  /** Reference */
  reference:         z.string().min(1).max(128),
  /** Description */
  description:       z.string().max(500).optional(),
  /** Authorized by */
  authorizedBy:      z.string().max(200).optional(),
  metadata:          z.record(z.unknown()).optional(),
});

export type VaultPayoutInput = z.infer<typeof vaultPayoutSchema>;

// ── Multi-Destination Payout ──────────────────────────────────────

/**
 * Fan-out payout: move funds from one vault account to multiple
 * destinations in a single atomic operation. Each leg creates its own
 * journal entry. The total of all legs must not exceed available balance.
 *
 * Mode options:
 *   FIXED      — each leg uses its own explicit `amount`
 *   PERCENT    — each leg uses its `splitPercent` of `totalAmount`
 *   BENEFICIARY — use all active saved beneficiaries on a connector,
 *                 with their saved defaultAmount / splitPercent
 */
export const multiPayoutLegSchema = z.object({
  destinationType: z.enum(["BANK_ACCOUNT", "VAULT_ACCOUNT", "S2S_SERVER", "TERMINAL", "WALLET"]),
  destinationCode: z.string().min(1).max(200),
  beneficiaryName: z.string().max(255).optional(),
  swiftCode:       z.string().max(20).optional(),
  /** Amount for this leg (required in FIXED mode) */
  amount:          z.union([z.string(), z.number()]).transform(String).optional(),
  /** Split percentage (required in PERCENT mode, 0–100) */
  splitPercent:    z.number().min(0).max(100).optional(),
  description:     z.string().max(500).optional(),
  metadata:        z.record(z.unknown()).optional(),
});

export const multiPayoutSchema = z.object({
  sourceVaultCode: z.string().min(1).max(100),
  currency:        z.string().regex(/^[A-Za-z]{3}$/).transform(s => s.toUpperCase()),
  /**
   * FIXED      — legs carry explicit amounts, totalAmount ignored
   * PERCENT    — legs carry splitPercent, totalAmount required
   * BENEFICIARY — use saved beneficiaries on connectorId
   */
  mode:            z.enum(["FIXED", "PERCENT", "BENEFICIARY"]),
  /** Required for PERCENT and BENEFICIARY modes */
  totalAmount:     z.union([z.string(), z.number()]).transform(String).optional(),
  /** Required for BENEFICIARY mode */
  connectorId:     z.string().uuid().optional(),
  /** Required for FIXED and PERCENT modes */
  legs:            z.array(multiPayoutLegSchema).min(1).max(50).optional(),
  reference:       z.string().min(1).max(128),
  authorizedBy:    z.string().max(200).optional(),
  description:     z.string().max(500).optional(),
  metadata:        z.record(z.unknown()).optional(),
});

export type MultiPayoutLeg   = z.infer<typeof multiPayoutLegSchema>;
export type MultiPayoutInput = z.infer<typeof multiPayoutSchema>;

// ── Vault Multi Payout (legacy batch — kept for backward compat) ──

export const vaultPayoutMultiSchema = z.object({
  payouts: z.array(vaultPayoutSchema),
});

export type VaultPayoutMultiInput = z.infer<typeof vaultPayoutMultiSchema>;
