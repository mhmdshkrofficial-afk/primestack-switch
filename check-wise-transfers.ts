import { config } from "./src/config/index.js";
import { wiseRequest } from "./src/modules/wallet/wise-virtual-account.js";

async function check() {
  const profileId = Number(config.wise.profileId);
  const apiKey = config.wise.apiKey;

  console.log("=== CHECKING WISE TRANSFERS ===\n");

  try {
    // Get transfers for this profile
    const response = await wiseRequest<unknown>(
      "GET",
      `/v1/transfers?profile=${profileId}&limit=10`,
    );

    console.log("Wise Transfers Response:");
    console.log(JSON.stringify(response, null, 2));
    console.log("");

    const transfers = Array.isArray(response) ? response : [];
    console.log(`Found ${transfers.length} transfers\n`);

    for (const t of transfers) {
      const transfer = t as any;
      console.log("Transfer ID:", transfer.id);
      console.log("Status:", transfer.status);
      console.log("Reference:", transfer.reference || transfer.details?.reference);
      console.log("Source:", transfer.sourceCurrency, transfer.sourceValue);
      console.log("Target:", transfer.targetCurrency, transfer.targetValue);
      console.log("Created:", transfer.created);
      console.log("");
    }

    process.exit(0);
  } catch (err: any) {
    console.error("Error:", err.message);
    process.exit(1);
  }
}

check();
