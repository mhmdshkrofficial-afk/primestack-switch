import { prisma } from "./src/core/database.js";
import { config } from "./src/config/index.js";
import { logger } from "./src/core/logger.js";
import { ledgerService } from "./src/modules/ledger/ledger.module.js";
import { generateReference } from "./src/shared/utils/crypto.js";
import { randomUUID } from "crypto";

// Direct Wise API call for payout
async function wiseRequest(method: string, path: string, body?: unknown): Promise<unknown> {
  const response = await fetch(`https://api.transferwise.com${path}`, {
    method,
    headers: {
      "Authorization": `Bearer ${config.wise.apiKey}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await response.text();
  if (!response.ok) {
    throw new Error(`Wise ${method} ${path} failed (HTTP ${response.status}): ${text.slice(0, 300)}`);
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
  console.log("=== REAL WISE PAYOUT ===\n");

  const amount = "1.00";
  const currency = "USD";
  const profileId = Number(config.wise.profileId);
  
  // Use the correct US ACH routing number format
  const recipient = {
    accountHolderName: "LOUIS CALTEN",
    routingNumber: "021000021",  // Chase Manhattan routing number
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
    // Step 1: Create Wise recipient
    console.log("Step 1: Creating Wise recipient...");
    const recipientResponse = await wiseRequest("POST", "/v1/accounts", {
      profileId: profileId,
      currency: currency,
      type: "aba",
      accountHolderName: recipient.accountHolderName,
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

    // Step 2: Create quote
    console.log("\nStep 2: Creating Wise quote...");
    const quoteResponse = await wiseRequest("POST", "/v3/quotes", {
      sourceCurrency: currency,
      targetCurrency: currency,
      sourceAmount: Number(amount),
      targetAccount: recipientId,
      payOut: "BANK_TRANSFER",
      preferredPayIn: "BALANCE",
    });

    const quoteId = safeText(asRecord(quoteResponse).id);
    console.log("Quote ID:", quoteId);

    // Step 3: Create transfer
    console.log("\nStep 3: Creating Wise transfer...");
    const transferResponse = await wiseRequest("POST", "/v1/transfers", {
      targetAccount: recipientId,
      quoteUuid: quoteId,
      customerTransactionId: randomUUID(),
      details: { reference: `PAYOUT-${Date.now()}` },
    });

    const transferId = safeText(asRecord(transferResponse).id);
    console.log("Transfer ID:", transferId);

    // Step 4: Fund the transfer
    console.log("\nStep 4: Funding Wise transfer...");
    const fundResponse = await wiseRequest(
      "POST",
      `/v3/profiles/${profileId}/transfers/${transferId}/payments`,
      { type: "BALANCE" },
    );

    const status = safeText(asRecord(fundResponse).status) || "PROCESSING";
    console.log("Fund status:", status);

    // Step 5: Post ledger entry
    console.log("\nStep 5: Posting ledger entry...");
    const reference = generateReference("PAYOUT");
    const journalRef = `JE-${reference}`;

    await ledgerService.postEntry({
      reference: journalRef,
      entryType: "PAYOUT",
      description: `Wise payout to ${recipient.accountHolderName}`,
      source: "WISE_PAYOUT",
      postedBy: "system",
      metadata: {
        provider: "WISE",
        recipient: recipient.accountHolderName,
        currency,
        amount: amount,
        externalReference: reference,
        wiseBalanceId: "direct-payout",
        initiatedAt: new Date().toISOString(),
        wiseTransferId: transferId,
      },
      lines: [
        { accountCode: "PLATFORM:RESERVE:USD", debit: amount, credit: "0" },
        { accountCode: "SYSTEM-FUNDING-USD", debit: "0", credit: amount },
      ],
    });

    console.log("Ledger entry posted:", journalRef);

    console.log("\n=== SUCCESS ===");
    console.log(`$${amount} sent to ${recipient.accountHolderName}`);
    console.log(`Wise Transfer ID: ${transferId}`);
    console.log(`Ledger Entry: ${journalRef}`);

    process.exit(0);
  } catch (err: any) {
    console.error("\n=== ERROR ===");
    console.error(err.message);
    process.exit(1);
  }
}

main();
