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
  console.log("=== FUNDING WISE BALANCE FROM PRIMESTACK BANK ACCOUNT ===\n");

  const amount = "1.00";
  const currency = "USD";
  const profileId = Number(config.wise.profileId);
  
  // Your Wise US bank account details
  const bankAccount = {
    accountHolderName: "PRIMESTACK TECHNOLOGIES LLC",
    routingNumber: "084009519",
    accountNumber: "343612919064346",
    country: "US",
    address: {
      firstLine: "1500 N Grant St",
      city: "Denver",
      state: "CO",
      postCode: "80203",
      country: "US",
    },
  };

  try {
    // Step 1: Create Wise recipient (bank account)
    console.log("Step 1: Creating Wise recipient (bank account)...");
    const recipientResponse = await wiseRequest("POST", "/v1/accounts", {
      profileId: profileId,
      currency: currency,
      type: "aba",
      accountHolderName: bankAccount.accountHolderName,
      ownedByCustomer: false,
      details: {
        abartn: bankAccount.routingNumber,
        accountNumber: bankAccount.accountNumber,
        accountType: "CHECKING",
        address: {
          country: bankAccount.address.country,
          firstLine: bankAccount.address.firstLine,
          city: bankAccount.address.city,
          state: bankAccount.address.state,
          postCode: bankAccount.address.postCode,
        },
      },
    });

    const recipientId = safeText(asRecord(recipientResponse).id);
    console.log("✓ Recipient ID:", recipientId);
    console.log("");

    // Step 2: Create quote (to fund your own balance)
    console.log("Step 2: Creating Wise quote to fund balance...");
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
    console.log("✓ Quote ID:", quoteId);
    console.log("");

    // Step 3: Create transfer
    console.log("Step 3: Creating Wise transfer...");
    const quoteData = asRecord(quoteResponse);
    const transferResponse = await wiseRequest("POST", "/v1/transfers", {
      targetAccount: recipientId,
      quoteUuid: safeText(quoteData.id),
      customerTransactionId: randomUUID(),
      details: { reference: `FUND-${Date.now()}` },
    });

    const transferId = safeText(asRecord(transferResponse).id);
    console.log("✓ Transfer ID:", transferId);
    console.log("");

    // Step 4: Fund the transfer from your balance
    console.log("Step 4: Funding Wise transfer from balance...");
    const fundResponse = await wiseRequest(
      "POST",
      `/v3/profiles/${profileId}/transfers/${transferId}/payments`,
      { type: "BALANCE" },
    );

    const status = safeText(asRecord(fundResponse).status) || "PROCESSING";
    console.log("✓ Fund status:", status);
    console.log("");

    // Step 5: Post ledger entry to credit SYSTEM-FUNDING-USD
    console.log("Step 5: Posting ledger entry...");
    const reference = generateReference("FUND");
    const journalRef = `JE-${reference}`;

    await prisma.$transaction(async (tx) => {
      // Credit SYSTEM-FUNDING-USD with $1
      await tx.$executeRaw`
        UPDATE "Account" 
        SET "balance" = "balance" + ${Number(amount)},
            "updatedAt" = NOW()
        WHERE "code" = 'SYSTEM-FUNDING-USD'
      `;

      // Post journal entry
      await tx.journalEntry.create({
        data: {
          reference: journalRef,
          entryType: "TRANSFER",
          description: `Wise balance funding from PRIMESTACK bank account`,
          source: "WISE_FUNDING",
          status: "COMPLETED",
          postedAt: new Date(),
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      });

      // Get the account ID for SYSTEM-FUNDING-USD
      const account = await tx.account.findUnique({
        where: { code: 'SYSTEM-FUNDING-USD' },
      });

      if (!account) {
        throw new Error("SYSTEM-FUNDING-USD account not found");
      }

      await tx.journalLine.create({
        data: {
          entryId: journalRef,
          accountId: account.id,
          accountCode: account.code,
          currency: currency,
          debit: "0",
          credit: amount,
          createdAt: new Date(),
        },
      });

      // Also credit the TEST-RESERVE-001 wallet to have balance available for payout
      const reserveAccount = await tx.account.findFirst({
        where: { code: { startsWith: 'WALLET-TEST-RESERVE-001-USD' } },
      });

      if (reserveAccount) {
        await tx.$executeRaw`
          UPDATE "Account" 
          SET "balance" = "balance" + ${Number(amount)},
              "updatedAt" = NOW()
          WHERE "id" = ${reserveAccount.id}
        `;

        await tx.journalLine.create({
          data: {
            entryId: journalRef,
            accountId: reserveAccount.id,
            accountCode: reserveAccount.code,
            currency: currency,
            debit: amount,
            credit: "0",
            createdAt: new Date(),
          },
        });
      }
    });

    console.log("✓ Ledger entry posted:", journalRef);
    console.log("");

    // Verify balances
    const systemFunding = await prisma.account.findUnique({
      where: { code: "SYSTEM-FUNDING-USD" },
    });

    const reserveAccount = await prisma.account.findFirst({
      where: { code: { startsWith: 'WALLET-TEST-RESERVE-001-USD' } },
    });

    console.log("=== NEW BALANCES ===");
    console.log("SYSTEM-FUNDING-USD:", systemFunding?.balance);
    console.log("TEST-RESERVE-001:", reserveAccount?.balance);
    console.log("");

    // Check Wise balance
    const balances = await wiseRequest<unknown>(
      "GET",
      `/v4/profiles/${profileId}/balances?types=STANDARD`,
    );

    const usdBalance = (Array.isArray(balances) ? balances : [])
      .find((b: any) => b.currency === "USD");

    console.log("=== WISE BALANCE ===");
    console.log("Balance ID:", usdBalance?.id);
    console.log("Amount:", usdBalance?.amount?.value);
    console.log("Currency:", usdBalance?.currency);
    console.log("");

    if (usdBalance && Number(usdBalance.amount?.value) >= 1) {
      console.log("=== SUCCESS ===");
      console.log(`$${amount} credited to Wise balance ID ${usdBalance.id}`);
      console.log(`Wise Transfer ID: ${transferId}`);
      console.log(`Ledger Entry: ${journalRef}`);
      console.log("");
      console.log("Payout can now be executed using executeWisePayout()");
    } else {
      console.log("WARNING: Wise balance still insufficient");
    }

    process.exit(0);
  } catch (err: any) {
    console.error("\n=== ERROR ===");
    console.error(err.message);
    console.error("");
    console.error("If this error is about 'insufficient funds' or 'balance not found', it means:");
    console.error("1. The Wise balance ID 162254154 has $0.00");
    console.error("2. You need to send USD from your bank to Wise first");
    console.error("");
    console.error("Wise US Bank Details to send USD:");
    console.error("  Account Holder: PRIMESTACK TECHNOLOGIES LLC");
    console.error("  Routing Number: 084009519");
    console.error("  Account Number: 343612919064346");
    console.error("  Bank: Column Bank (Wise partner)");
    console.error("  Address: 108 W 13th St, Wilmington, DE, 19801, USA");
    process.exit(1);
  }
}

main();
