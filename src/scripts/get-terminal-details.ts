// scripts/get-terminal-details.ts
import { prisma } from "../core/database.js";
import { logger } from "../core/logger.js";
import { config } from "../config/index.js";

async function getTerminalDetails() {
  console.log("=".repeat(80));
  console.log("POS TERMINAL DEVICE DETAILS REPORT");
  console.log("=".repeat(80));
  console.log(`Report Generated: ${new Date().toISOString()}`);
  console.log(`Database: ${config.database.url}`);
  console.log();

  try {
    // Get all terminals
    const terminals = await prisma.terminal.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        merchant: {
          select: {
            id: true,
            code: true,
            legalName: true,
            email: true,
            phone: true,
          },
        },
      },
    });

    console.log(`Total Terminals: ${terminals.length}`);
    console.log();

    // Show platform config info
    console.log("-".repeat(80));
    console.log("PLATFORM CONFIGURATION");
    console.log("-".repeat(80));
    console.log(`HOST IP:                ${config.app.host}`);
    console.log(`HOST PORT:              ${config.app.port}`);
    console.log(`DATABASE:               ${config.database.url.split('@')[1] || 'localhost:5432'}`);
    console.log(`REDIS:                  ${config.redis.host}:${config.redis.port}`);
    console.log();

    for (const terminal of terminals) {
      console.log("-".repeat(80));
      console.log(`TERMINAL: ${terminal.tid}`);
      console.log("-".repeat(80));
      console.log(`1. SERIAL NO:           ${terminal.serialNumber || "N/A"}`);
      console.log(`2. POS TERMINAL (TID):  ${terminal.tid}`);
      console.log(`3. POS MODEL:           ${terminal.model || "N/A"}`);
      console.log(`4. ISY NO:              ${terminal.merchant.id} (${terminal.merchant.code})`);
      console.log(`5. SOFTWARE VER:        ${terminal.osVersion || "N/A"} / ${terminal.firmwareVersion || "N/A"}`);
      console.log();
      console.log("NETWORK CONFIGURATION:");
      
      // Parse config JSON if available
      if (terminal.config && typeof terminal.config === "object") {
        console.log(`6. HOST IP:             ${terminal.config.hostIp || "N/A"}`);
        console.log(`7. HOST PORT:           ${terminal.config.hostPort || "N/A"}`);
        console.log(`8. GATEWAY:             ${terminal.config.gateway || "N/A"}`);
        console.log(`9. SUBNET MASK:         ${terminal.config.subnetMask || "N/A"}`);
        console.log(`10. SIM OPERATOR:       ${terminal.config.simOperator || "N/A"}`);
        console.log(`11. IMSI:               ${terminal.config.imsi || "N/A"}`);
        console.log(`12. IMEI:               ${terminal.config.imei || "N/A"}`);
        console.log(`13. SIM ID (ICCID):     ${terminal.config.simId || "N/A"}`);
        console.log(`14. DNS1 / DNS2:        ${terminal.config.dns1 || "N/A"} / ${terminal.config.dns2 || "N/A"}`);
        console.log(`15. DUAL STACK IP:      ${terminal.config.ipv6 || "N/A"} / ${terminal.config.ipv4 || "N/A"}`);
      } else {
        console.log("6-15. Network config:   Config not populated on terminal");
        console.log("                      Note: Terminal config fields need to be set via terminal update");
      }
      
      console.log();
      console.log("FINANCIAL INFORMATION:");
      console.log(`    Note: Account balances require separate query via terminal code`);
      console.log();
      console.log(`MERCHANT:             ${terminal.merchant.legalName || terminal.merchant.code}`);
      console.log(`EMAIL:                ${terminal.merchant.email || "N/A"}`);
      console.log(`PHONE:                ${terminal.merchant.phone || "N/A"}`);
      console.log();
      console.log(`STATUS:               ${terminal.status}`);
      console.log(`REGISTERED AT:        ${terminal.createdAt}`);
      console.log(`UPDATED AT:           ${terminal.updatedAt}`);
      console.log();
    }

    console.log("=".repeat(80));
    console.log("NOTE: Terminal network configuration must be populated via terminal update");
    console.log("Use PATCH /terminals/:id endpoint to set network config fields:");
    console.log("- hostIp, hostPort, gateway, subnetMask");
    console.log("- simOperator, imsi, imei, simId (ICCID)");
    console.log("- dns1, dns2, ipv6, ipv4");
    console.log("=".repeat(80));

    await prisma.$disconnect();
    process.exit(0);
  } catch (error) {
    console.error("Error:", error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

getTerminalDetails();
