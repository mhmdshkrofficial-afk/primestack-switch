import { config } from "./src/config/index.js";
import { wiseRequest } from "./src/modules/wallet/wise-virtual-account.js";

async function test() {
  const profileId = config.wise.profileId;
  const apiKey = config.wise.apiKey;
  
  console.log("Wise Configuration:");
  console.log("  Profile ID:", profileId);
  console.log("  API Key:", apiKey?.slice(0, 10) + "...");
  console.log("  Environment:", config.wise.environment);
  console.log("");
  
  // Direct API call to get balances
  try {
    const balances = await wiseRequest<unknown>(
      "GET",
      `/v4/profiles/${profileId}/balances?types=STANDARD`,
    );
    
    console.log("Wise Balances Response:");
    console.log(JSON.stringify(balances, null, 2));
    
    const usdBalance = (Array.isArray(balances) ? balances : [])
      .find((b: any) => b.currency === "USD");
    
    if (usdBalance) {
      console.log("");
      console.log("USD Balance:");
      console.log("  Balance ID:", usdBalance.id);
      console.log("  Amount:", usdBalance.amount?.value);
      console.log("  Currency:", usdBalance.currency);
    }
    
    process.exit(0);
  } catch (error: any) {
    console.log("Error:", error.message);
    console.log("");
    console.log("This means the Wise API credentials are NOT working or the profile has no balances.");
    process.exit(1);
  }
}

test();
