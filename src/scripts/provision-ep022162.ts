/**
 * Provision terminal EP022162 for live transactions:
 *   1. Create ledger accounts for all 5 configured currencies
 *   2. Issue an HMAC key for merchant PSM-4AA182A2
 */
import { PrismaClient } from "@prisma/client";
import { randomBytes } from "crypto";

const p = new PrismaClient({ log: [] });

const TID        = "EP022162";
const MERCHANT   = "PSM-4AA182A2";
const CURRENCIES = ["USD", "EUR", "GBP", "AED", "INR"];
const KEY_ID     = "psk_ep022162_001";

async function main() {
  // ── 1. Find merchant ────────────────────────────
  const merchant = await p.merchant.findUnique({ where: { code: MERCHANT } });
  if (!merchant) throw new Error(`Merchant ${MERCHANT} not found`);
  console.log(`\n✓ Merchant found: ${merchant.id} — ${merchant.legalName}`);

  // ── 2. Provision terminal ledger accounts ───────
  console.log("\nProvisioning terminal ledger accounts...");
  for (const currency of CURRENCIES) {
    const code = `TERMINAL-${TID}-${currency}`;
    const existing = await p.account.findUnique({ where: { code }, select: { code: true, balance: true } });
    if (existing) {
      console.log(`  SKIP ${code} — already exists (balance: ${existing.balance})`);
      continue;
    }
    await p.account.create({
      data: {
        code,
        name: `Terminal Account: ${TID} (${currency})`,
        type:    "LIABILITY",
        subtype: "TERMINAL",
        currency,
        balance: 0,
      },
    });
    console.log(`  ✓ Created ${code}`);
  }

  // ── 3. Issue HMAC key for merchant ──────────────
  console.log("\nIssuing HMAC key for merchant...");
  const existing = await p.hmacKey.findFirst({ where: { keyId: KEY_ID } });
  let secret: string;
  if (existing) {
    console.log(`  SKIP — key ${KEY_ID} already exists (status: ${existing.status})`);
    secret = existing.secret;
  } else {
    secret = randomBytes(32).toString("hex");
    await p.hmacKey.create({
      data: {
        keyId:      KEY_ID,
        secret,
        merchantId: merchant.id,
        algorithm:  "sha256",
        status:     "ACTIVE",
      },
    });
    console.log(`  ✓ Created key: ${KEY_ID}`);
  }

  // ── 4. Verify ───────────────────────────────────
  const accounts = await p.account.findMany({
    where: { code: { startsWith: `TERMINAL-${TID}` } },
    select: { code: true, status: true, currency: true, balance: true },
  });
  const key = await p.hmacKey.findUnique({
    where: { keyId: KEY_ID },
    select: { keyId: true, status: true, expiresAt: true },
  });

  console.log("\n════════════════════════════════════════");
  console.log("         PROVISIONING COMPLETE");
  console.log("════════════════════════════════════════");
  console.log("\nTERMINAL LEDGER ACCOUNTS:");
  for (const a of accounts) {
    console.log(`  ${a.code} | ${a.status} | bal: ${a.balance}`);
  }
  console.log("\nHMAC KEY:");
  console.log(`  Key ID:  ${key?.keyId}`);
  console.log(`  Status:  ${key?.status}`);
  console.log(`  Expires: ${key?.expiresAt ?? "never"}`);
  console.log(`  Secret:  ${secret}`);
  console.log("\n⚠️  COPY THE SECRET NOW — it will not be shown again.");
  console.log("\n════════════════════════════════════════");
  console.log("AUTHENTICATION HEADERS (for POST /t2t/transfer):");
  console.log(`  x-primestack-key-id:    ${KEY_ID}`);
  console.log(`  x-primestack-timestamp: <unix-ms>`);
  console.log(`  x-primestack-nonce:     <unique-16-128-char>`);
  console.log(`  x-primestack-signature: HMAC-SHA256(secret, keyId+timestamp+nonce+body)`);
  console.log("════════════════════════════════════════\n");

  await p.$disconnect();
}

main().catch((e) => { console.error(e); process.exit(1); });
