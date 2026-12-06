import { config } from "./src/config/index.js";
import { wiseRequest } from "./src/modules/wallet/wise-virtual-account.js";

async function check() {
  const profileId = config.wise.profileId;
  
  // Get ALL balance types
  try {
    const balances = await wiseRequest<unknown>(
      "GET",
      `/v4/profiles/${profileId}/balances?types=STANDARD,SAVING,INVESTMENT`,
    );
    
    console.log("ALL Wise Balances (all types):");
    const usdBalances = (Array.isArray(balances) ? balances : [])
      .filter((b: any) => b.currency === "USD");
    
    console.log(`Found ${usdBalances.length} USD balances:`);
    for (const b of usdBalances) {
      console.log("");
      console.log("  Balance ID:", b.id);
      console.log("  Type:", b.type);
      console.log("  Amount:", b.amount?.value);
      console.log("  Cash Amount:", b.cashAmount?.value);
      console.log("  Total Worth:", b.totalWorth?.value);
    }
    
    process.exit(0);
  } catch (error: any) {
    console.log("Error:", error.message);
    process.exit(1);
  }
}

check();
