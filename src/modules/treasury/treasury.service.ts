import { Prisma, type PrismaClient } from "@prisma/client";
import { createCipheriv, createDecipheriv, randomBytes } from "crypto";
import { Decimal } from "../../core/decimal.js";
import { LedgerService } from "../ledger/ledger.service.js";
import { AppError, NotFoundError } from "../../core/errors.js";
import { logger } from "../../core/logger.js";

/**
 * Treasury Service
 *
 * Manages the platform's financial reserves and liquidity:
 *   - Treasury connection config (endpoint URL, API key, secret key, public key)
 *   - Float management (operational float for each currency)
 *   - Liquidity pools (available vs reserved liquidity)
 *   - Reserve accounts (settlement, contingency reserves)
 *   - Low balance alerts and auto-replenishment triggers
 *
 * All treasury accounts are linked to the ledger for consistency.
 */

// ── Encryption helpers (AES-256-GCM) ─────────────────────────────────────────
// The encryption key is sourced from the same S2S_SECRET_KEY used by s2s-crypto.ts,
// or falls back to TREASURY_ENCRYPTION_KEY. Must be a 64-char hex string (32 bytes).

function getEncKey(): Buffer {
  const hex = (process.env.TREASURY_ENCRYPTION_KEY ?? process.env.S2S_SECRET_KEY ?? "").trim();
  if (!/^[0-9a-fA-F]{64}$/.test(hex)) {
    throw new AppError(
      "TREASURY_ENCRYPTION_KEY (or S2S_SECRET_KEY) must be a 64-character hex string",
      500,
      "TREASURY_ENCRYPTION_KEY_INVALID",
    );
  }
  return Buffer.from(hex, "hex");
}

function encrypt(plaintext: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getEncKey(), iv);
  const enc = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${tag.toString("hex")}:${enc.toString("hex")}`;
}

function decrypt(ciphertext: string): string {
  const parts = ciphertext.split(":");
  if (parts.length !== 3) throw new AppError("Malformed treasury ciphertext", 500, "TREASURY_DECRYPT_ERROR");
  const [ivHex, tagHex, encHex] = parts;
  const decipher = createDecipheriv("aes-256-gcm", getEncKey(), Buffer.from(ivHex, "hex"));
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  return decipher.update(Buffer.from(encHex, "hex")).toString("utf8") + decipher.final("utf8");
}

/** Mask all but the last 4 chars of a secret for display. */
function maskSecret(value: string): string {
  if (value.length <= 4) return "****";
  return "*".repeat(value.length - 4) + value.slice(-4);
}

export class TreasuryService {
  constructor(
    private prisma: PrismaClient,
    private ledgerService: LedgerService,
  ) {}

  // ── Treasury Connection Config ───────────────────

  /**
   * Upsert the treasury connection config (singleton row named "primary").
   * secretKey and apiKey are AES-256-GCM encrypted before storage.
   */
  async saveTreasuryConnection(input: {
    endpointUrl: string;
    apiKey: string;
    secretKey: string;
    publicKey?: string;
  }) {
    if (!input.endpointUrl.startsWith("https://")) {
      throw new AppError("endpointUrl must be an HTTPS URL", 422, "TREASURY_ENDPOINT_INVALID");
    }
    if (input.apiKey.length < 8) {
      throw new AppError("apiKey must be at least 8 characters", 422, "TREASURY_API_KEY_TOO_SHORT");
    }
    if (input.secretKey.length < 16) {
      throw new AppError("secretKey must be at least 16 characters", 422, "TREASURY_SECRET_KEY_TOO_SHORT");
    }

    const encApiKey    = encrypt(input.apiKey);
    const encSecretKey = encrypt(input.secretKey);

    const conn = await this.prisma.treasuryConnection.upsert({
      where:  { name: "primary" },
      create: {
        name:        "primary",
        endpointUrl: input.endpointUrl,
        apiKey:      encApiKey,
        secretKey:   encSecretKey,
        publicKey:   input.publicKey ?? null,
        status:      "ACTIVE",
      },
      update: {
        endpointUrl: input.endpointUrl,
        apiKey:      encApiKey,
        secretKey:   encSecretKey,
        publicKey:   input.publicKey !== undefined ? (input.publicKey || null) : undefined,
        status:      "ACTIVE",
      },
    });

    logger.info({ id: conn.id }, "Treasury connection config saved");
    return this.sanitizeConnection(conn);
  }

  /**
   * Return the connection config with secrets masked for display.
   */
  async getTreasuryConnection() {
    const conn = await this.prisma.treasuryConnection.findUnique({ where: { name: "primary" } });
    if (!conn) return null;
    return this.sanitizeConnection(conn);
  }

  /**
   * Return the decrypted connection for internal use (e.g. making API calls).
   */
  async getTreasuryConnectionDecrypted() {
    const conn = await this.prisma.treasuryConnection.findUnique({ where: { name: "primary" } });
    if (!conn) throw new NotFoundError("Treasury connection", "primary");
    return {
      id:          conn.id,
      endpointUrl: conn.endpointUrl,
      apiKey:      decrypt(conn.apiKey),
      secretKey:   decrypt(conn.secretKey),
      publicKey:   conn.publicKey ?? null,
      status:      conn.status,
    };
  }

  /**
   * Probe the treasury endpoint with the stored API key to verify connectivity.
   * Sends a signed GET /health (or bare GET) and reports status + latency.
   */
  async pingTreasuryConnection(): Promise<{ reachable: boolean; statusCode: number | null; latencyMs: number; error: string | null }> {
    const conn = await this.getTreasuryConnectionDecrypted();
    const url  = conn.endpointUrl.replace(/\/$/, "") + "/health";
    const start = Date.now();
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(url, {
        method:  "GET",
        headers: { "Authorization": `Bearer ${conn.apiKey}`, "Accept": "application/json" },
        signal:  controller.signal,
        redirect: "follow",
      }).finally(() => clearTimeout(timer));
      return { reachable: res.ok, statusCode: res.status, latencyMs: Date.now() - start, error: res.ok ? null : `HTTP_${res.status}` };
    } catch (err) {
      const isTimeout = err instanceof Error && err.name === "AbortError";
      return { reachable: false, statusCode: null, latencyMs: Date.now() - start, error: isTimeout ? "ETIMEDOUT" : "UNREACHABLE" };
    }
  }

  private sanitizeConnection(conn: { id: string; name: string; endpointUrl: string; apiKey: string; secretKey: string; publicKey: string | null; status: string; createdAt: Date; updatedAt: Date }) {
    return {
      id:          conn.id,
      name:        conn.name,
      endpointUrl: conn.endpointUrl,
      apiKeyMasked: maskSecret(decrypt(conn.apiKey)),
      secretKeyMasked: maskSecret(decrypt(conn.secretKey)),
      publicKey:   conn.publicKey ?? null,
      status:      conn.status,
      createdAt:   conn.createdAt,
      updatedAt:   conn.updatedAt,
    };
  }

  // ── Float Accounts ──────────────────────────────

  async createFloatAccount(input: {
    name: string;
    currency: string;
    minBalance?: string;
    maxBalance?: string;
    initialBalance?: string;
  }) {
    // Create a ledger account for this float
    const accountCode = `FLOAT-${input.name}-${input.currency}`;
    const account = await this.ledgerService.createAccount({
      code: accountCode,
      name: `Float: ${input.name}`,
      type: "ASSET",
      subtype: "FLOAT",
      currency: input.currency,
    });

    const float = await this.prisma.floatAccount.create({
      data: {
        name: input.name,
        accountId: account.id,
        currency: input.currency,
        balance: input.initialBalance ? new Decimal(input.initialBalance).toNumber() : 0,
        minBalance: input.minBalance ? new Decimal(input.minBalance).toNumber() : 0,
        maxBalance: input.maxBalance ? new Decimal(input.maxBalance).toNumber() : undefined,
      },
      include: { account: true },
    });

    logger.info({ floatId: float.id, name: input.name, currency: input.currency }, "Float account created");
    return float;
  }

  async getFloatAccount(id: string) {
    const float = await this.prisma.floatAccount.findUnique({
      where: { id },
      include: { account: true },
    });
    if (!float) throw new NotFoundError("Float account", id);
    return float;
  }

  async listFloatAccounts(currency?: string) {
    const where: Prisma.FloatAccountWhereInput = {};
    if (currency) where.currency = currency;

    return this.prisma.floatAccount.findMany({
      where,
      include: { account: true },
      orderBy: { createdAt: "desc" },
    });
  }

  async checkLowBalance(): Promise<Array<{ id: string; name: string; balance: string; minBalance: string; currency: string }>> {
    const floats = await this.prisma.floatAccount.findMany({
      where: { status: "ACTIVE" },
    });

    const lowBalance: Array<{ id: string; name: string; balance: string; minBalance: string; currency: string }> = [];

    for (const float of floats) {
      const balance = new Decimal(float.balance);
      const min = new Decimal(float.minBalance);
      if (balance.lt(min)) {
        lowBalance.push({
          id: float.id,
          name: float.name,
          balance: balance.toString(),
          minBalance: min.toString(),
          currency: float.currency,
        });
      }
    }

    if (lowBalance.length > 0) {
      logger.warn({ count: lowBalance.length }, "Low balance float accounts detected");
    }

    return lowBalance;
  }

  // ── Liquidity Pools ──────────────────────────────

  async createLiquidityPool(input: {
    name: string;
    currency: string;
    totalLiquidity: string;
  }) {
    return this.prisma.liquidityPool.create({
      data: {
        name: input.name,
        currency: input.currency,
        totalLiquidity: new Decimal(input.totalLiquidity).toNumber(),
        availableLiquidity: new Decimal(input.totalLiquidity).toNumber(),
      },
    });
  }

  async getLiquidityPool(id: string) {
    const pool = await this.prisma.liquidityPool.findUnique({ where: { id } });
    if (!pool) throw new NotFoundError("Liquidity pool", id);
    return pool;
  }

  async listLiquidityPools(currency?: string) {
    const where: Prisma.LiquidityPoolWhereInput = {};
    if (currency) where.currency = currency;
    return this.prisma.liquidityPool.findMany({ where, orderBy: { createdAt: "desc" } });
  }

  async updateLiquidity(id: string, input: { totalLiquidity?: string; reservedLiquidity?: string }) {
    const pool = await this.prisma.liquidityPool.findUnique({ where: { id } });
    if (!pool) throw new NotFoundError("Liquidity pool", id);

    const total = input.totalLiquidity ? new Decimal(input.totalLiquidity) : new Decimal(pool.totalLiquidity);
    const reserved = input.reservedLiquidity ? new Decimal(input.reservedLiquidity) : new Decimal(pool.reservedLiquidity);
    const available = total.minus(reserved);
    const utilizationRate = total.gt(0) ? reserved.div(total).times(100).toNumber() : 0;

    return this.prisma.liquidityPool.update({
      where: { id },
      data: {
        totalLiquidity: total.toNumber(),
        reservedLiquidity: reserved.toNumber(),
        availableLiquidity: available.toNumber(),
        utilizationRate,
      },
    });
  }

  // ── Reserve Accounts ────────────────────────────

  async createReserveAccount(input: {
    name: string;
    type: string; // "SETTLEMENT", "RESERVE", "CONTINGENCY"
    currency: string;
    minReserve?: string;
    initialBalance?: string;
  }) {
    return this.prisma.reserveAccount.create({
      data: {
        name: input.name,
        type: input.type,
        currency: input.currency,
        balance: input.initialBalance ? new Decimal(input.initialBalance).toNumber() : 0,
        minReserve: input.minReserve ? new Decimal(input.minReserve).toNumber() : 0,
      },
    });
  }

  async listReserveAccounts(type?: string) {
    const where: Prisma.ReserveAccountWhereInput = {};
    if (type) where.type = type;
    return this.prisma.reserveAccount.findMany({ where, orderBy: { createdAt: "desc" } });
  }

  async getReserveAccount(id: string) {
    const reserve = await this.prisma.reserveAccount.findUnique({ where: { id } });
    if (!reserve) throw new NotFoundError("Reserve account", id);
    return reserve;
  }
}
