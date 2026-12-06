import { prisma } from "./src/core/database.js";
import { config } from "./src/config/index.js";
import { wiseRequest } from "./src/modules/wallet/wise-virtual-account.js";

async function getDetails() {
  await prisma.$connect();
  
  // Get TEST-RESERVE virtual account
  const va = await prisma.virtualAccount.findFirst({
    where: { wallet: { walletAddress: "TEST-RESERVE-001" } },
  });
  
  console.log("Wise Virtual Account:");
  console.log("  External ID (Balance ID):", va?.externalId);
  console.log("  Account Number:", va?.accountNumber);
  console.log("  Wallet:", va?.walletId);
  console.log("");
  
  // Get Wise account details
  const profileId = config.wise.profileId;
  console.log("Wise Profile ID:", profileId);
  console.log("");
  
  // Fetch Wise account details
  try {
    const accountDetails = await wiseRequest<unknown>(
      "GET",
      `/v1/profiles/${profileId}/account-details`,
    );
    
    console.log("Wise Account Details:");
    const usdAccount = (Array.isArray(accountDetails) ? accountDetails : [])
      .map((a: any) => ({ ...a, currency: a.currency?.code || a.currency }))
      .find((a: any) => a.currency === "USD" && !a.deprecated);
    
    if (usdAccount) {
      console.log("  Currency:", usdAccount.currency);
      console.log("  Account Holder:", usdAccount.accountHolder);
      console.log("  Account Number:", usdAccount.accountNumber);
      console.log("  IBAN:", usdAccount.iban);
      console.log("  BIC/SWIFT:", usdAccount.bic);
      console.log("  Country:", usdAccount.country);
    }
    
    process.exit(0);
  } catch (error: any) {
    console.log("Error fetching Wise details:", error.message);
    process.exit(1);
  }
}

getDetails();
