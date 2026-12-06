import { prisma } from "./src/core/database.js";
import { config } from "./src/config/index.js";
import { logger } from "./src/core/logger.js";
import { generateReference } from "./src/shared/utils/crypto.js";
import { randomUUID } from "crypto";

// Direct Wise API call
async function wiseRequest(method: string, path: string, body?: unknown): Promise<unknown> {
  const response = await fetch(`https://api.transferwise.com${path}`, {
    method,
    headers: {
      "Authorization": `Bearer ${config.wise.apiKey}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(30000),
  });

  const text = await response.text();
  if (!response.ok) {
    throw new Error(`Wise ${method} ${path} failed (HTTP ${response.status}): ${text.slice(0, 500)}`);
  }
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`Wise ${method} ${path} returned a non-JSON response`);
  }
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function safeText(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number") return String(value);
  return "";
}

async function main() {
  console.log("=== SEND $1 TO LOUIS CALTEN BANK ===\n");

  const amount = "1.00";
  const currency = "USD";
  const profileId = Number(config.wise.profileId);
  
  // LOUIS CALTEN bank details
  const recipient = {
    name: "LOUIS CALTEN USA",
    routingNumber: "021000021",
    accountNumber: "029905003783",
    country: "US",
    address: {
      firstLine: "123 Main St",
      city: "New York",
      state: "NY",
      postCode: "10001",
      country: "US",
    },
  };

  try {
    // Check Wise balance
    console.log("Step 0: Checking Wise balance...");
    const balances = await wiseRequest<unknown>(
      "GET",
      `/v4/profiles/${profileId}/balances?types=STANDARD`,
    );

    const usdBalance = (Array.isArray(balances) ? balances : [])
      .find((b: any) => b.currency === "USD");

    console.log("USD Balance ID:", usdBalance?.id);
    console.log("USD Balance Amount:", usdBalance?.amount?.value);
    console.log("");

    if (!usdBalance || Number(usdBalance.amount?.value) < parseFloat(amount)) {
      console.log("ERROR: Insufficient funds in Wise balance!");
      console.log("Wise balance:", usdBalance?.amount?.value, "Need:", amount);
      console.log("");
      console.log("You need to fund Wise first by sending USD to:");
      console.log("  PRIMESTACK TECHNOLOGIES LLC");
      console.log("  Routing: 084009519");
      console.log("  Account: 343612919064346");
      console.log("  Address: 108 W 13th St, Wilmington, DE, 19801, USA");
      console.log("");
      console.log("Or send from your bank to LOUIS CALTEN's bank directly.");
      process.exit(1);
    }

    // Step 1: Create recipient
    console.log("Step 1: Creating Wise recipient...");
    const recipientResponse = await wiseRequest("POST", "/v1/accounts", {
      profileId: profileId,
      currency: currency,
      type: "aba",
      accountHolderName: recipient.name,
      ownedByCustomer: false,
      details: {
        abartn: recipient.routingNumber,
        accountNumber: recipient.accountNumber,
        accountType: "CHECKING",
        address: {
          country: recipient.address.country,
          firstLine: recipient.address.firstLine,
          city: recipient.address.city,
          state: recipient.address.state,
          postCode: recipient.address.postCode,
        },
      },
    });

    const recipientId = safeText(asRecord(recipientResponse).id);
    console.log("Recipient ID:", recipientId);
    console.log("");

    // Step 2: Create quote
    console.log("Step 2: Creating Wise quote...");
    const quoteResponse = await wiseRequest("POST", "/v3/quotes", {
      profileId: profileId,
      sourceCurrency: currency,
      targetCurrency: currency,
      sourceAmount: Number(amount),
      targetAccount: recipientId,
      payOut: "BANK_TRANSFER",
      preferredPayIn: "BALANCE",
    });

    const quoteId = safeText(asRecord(quoteResponse).id);
    console.log("Quote ID:", quoteId);
    console.log("");

    // Step 3: Create transfer
    console.log("Step 3: Creating Wise transfer...");
    const transferResponse = await wiseRequest("POST", "/v1/transfers", {
      profileId: profileId,
      targetAccount: recipientId,
      quoteUuid: quoteId,
      customerTransactionId: randomUUID(),
      details: { reference: `PAYOUT-${Date.now()}` },
    });

    const transferId = safeText(asRecord(transferResponse).id);
    console.log("Transfer ID:", transferId);
    console.log("");

    // Step 4: Fund the transfer
    console.log("Step 4: Funding Wise transfer...");
    const fundResponse = await wiseRequest(
      "POST",
      `/v3/profiles/${profileId}/transfers/${transferId}/payments`,
      { type: "BALANCE" },
    );

    const status = safeText(asRecord(fundResponse).status) || "PROCESSING";
    console.log("Fund status:", status);
    console.log("");

    // Step 5: Post ledger entry
    console.log("Step 5: Posting ledger entry...");
    const reference = generateReference("PAYOUT");
    const journalRef = `JE-${reference}`;

    await prisma.$transaction(async (tx) => {
      // Debit PLATFORM:RESERVE:USD (liability reduction)
      await tx.$executeRaw`
        UPDATE "Account" 
        SET "balance" = "balance" - ${Number(amount)},
            "updatedAt" = NOW()
        WHERE "code" = 'PLATFORM:RESERVE:USD'
      `;

      const reserveAcct = await tx.account.findUnique({
        where: { code: 'PLATFORM:RESERVE:USD' },
      });

      if (!reserveAcct) {
        throw new Error("PLATFORM:RESERVE:USD account not found");
      }

      const entry = await tx.journalEntry.create({
        data: {
          reference: journalRef,
          entryType: "PAYOUT",
          description: `Wise payout to ${recipient.name} - Bank transfer to US account`,
          source: "WISE_PAYOUT",
          status: "POSTED",
          postedAt: new Date(),
          createdAt: new Date(),
          updatedAt: new Date(),
          metadata: {
            provider: "WISE",
            recipient: recipient.name,
            currency,
            amount: amount,
            externalReference: reference,
            wiseBalanceId: usdBalance.id,
            wiseTransferId: transferId,
            initiatedAt: new Date().toISOString(),
          },
        },
      });

      await tx.journalLine.create({
        data: {
          entryId: entry.id,
          accountId: reserveAcct.id,
          currency: currency,
          debit: amount,
          credit: "0",
          createdAt: new Date(),
        },
      });
    });

    console.log("Ledger entry posted:", journalRef);
    console.log("");

    console.log("=== SUCCESS ===");
    console.log("$" + amount + " transfer submitted to Wise");
    console.log("Transfer ID: " + transferId);
    console.log("Quote ID: " + quoteId);
    console.log("Ledger Entry: " + journalRef);
    console.log("");
    console.log("Wise will send the money to LOUIS CALTEN's bank account.");
    console.log("Check Wise dashboard for transfer status.");

    process.exit(0);
  } catch (err: any) {
    console.error("\n=== ERROR ===");
    console.error(err.message);
    console.error("");
    console.error("Wise US Bank Details (to fund your balance first):");
    console.error("  Account: PRIMESTACK TECHNOLOGIES LLC");
    console.error("  Routing: 084009519");
    console.error("  Account: 343612919064346");
    console.error("  Address: 108 W 13th St, Wilmington, DE, 19801, USA");
    console.error("");
    console.error("LOUIS CALTEN Bank Details:");
    console.error("  Name: LOUIS CALTEN USA");
    console.error("  Routing: 021000021");
    console.error("  Account: 029905003783");
    process.exit(1);
  }
}

main();
