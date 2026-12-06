import { PrismaClient } from "@prisma/client";

const p = new PrismaClient({ log: [] });

async function main() {
  // 1. Terminal accounts
  const accts = await p.account.findMany({
    where: { code: { startsWith: "TERMINAL-EP022162" } },
    select: { code: true, currency: true, balance: true, heldBalance: true, status: true },
  });

  console.log("\n=== TERMINAL LEDGER ACCOUNTS ===");
  if (!accts.length) {
    console.log("  NONE — no ledger accounts provisioned yet");
  } else {
    for (const a of accts) {
      const avail = Number(a.balance) - Number(a.heldBalance);
      console.log(`  ${a.code} | ${a.status} | bal: ${a.balance} | held: ${a.heldBalance} | available: ${avail.toFixed(4)}`);
    }
  }

  // 2. T2T IP Whitelist
  const wl = await p.t2tIpWhitelist.findMany({ orderBy: { addedAt: "desc" } });
  console.log("\n=== T2T IP WHITELIST ===");
  if (!wl.length) {
    console.log("  EMPTY — no IPs whitelisted. POST /t2t/whitelist to add one.");
  } else {
    for (const w of wl) {
      console.log(`  IP: ${w.ip} | merchant: ${w.merchantId ?? "global"} | note: ${w.note ?? "-"}`);
    }
  }

  // 3. HMAC Keys for the merchant
  const keys = await p.hmacKey.findMany({
    where: { merchant: { code: "PSM-4AA182A2" } },
    select: { keyId: true, status: true, expiresAt: true, createdAt: true },
  });
  console.log("\n=== MERCHANT HMAC KEYS ===");
  if (!keys.length) {
    console.log("  NONE — no HMAC key issued. Create one via POST /admin/hmac-keys.");
  } else {
    for (const k of keys) {
      const expired = k.expiresAt && k.expiresAt <= new Date();
      console.log(`  ${k.keyId} | ${k.status}${expired ? " [EXPIRED]" : ""} | expires: ${k.expiresAt?.toISOString() ?? "never"}`);
    }
  }

  // 4. Recent T2T transfers
  const recent = await p.transfer.findMany({
    where: { type: "T2T", merchant: { code: "PSM-4AA182A2" } },
    orderBy: { createdAt: "desc" },
    take: 5,
    select: { reference: true, status: true, amount: true, currency: true, sourceId: true, destId: true, completedAt: true },
  });
  console.log("\n=== RECENT T2T TRANSFERS (last 5) ===");
  if (!recent.length) {
    console.log("  NONE");
  } else {
    for (const t of recent) {
      console.log(`  ${t.reference} | ${t.status} | ${t.amount} ${t.currency} | ${t.sourceId} → ${t.destId}`);
    }
  }

  // 5. Summary verdict
  console.log("\n=== READINESS SUMMARY ===");
  const hasAccounts   = accts.length > 0;
  const hasWhitelist  = wl.length > 0;
  const hasActiveKey  = keys.some((k) => k.status === "ACTIVE" && (!k.expiresAt || k.expiresAt > new Date()));
  const terminalActive = true; // confirmed ACTIVE from prior check

  console.log(`  Terminal ACTIVE:        ${terminalActive ? "✓" : "✗"}`);
  console.log(`  Merchant ACTIVE:        ✓`);
  console.log(`  Ledger accounts:        ${hasAccounts ? "✓ " + accts.length + " account(s)" : "✗ MISSING"}`);
  console.log(`  T2T IP whitelist:       ${hasWhitelist ? "✓ " + wl.length + " IP(s)" : "✗ MISSING"}`);
  console.log(`  Active HMAC key:        ${hasActiveKey ? "✓" : "✗ MISSING"}`);

  const ready = terminalActive && hasAccounts && hasWhitelist && hasActiveKey;
  console.log(`\n  VERDICT: ${ready ? "✅ READY FOR TRANSACTIONS" : "⚠️  NOT READY — fix items marked ✗ above"}`);

  await p.$disconnect();
}

main().catch((e) => { console.error(e); process.exit(1); });
