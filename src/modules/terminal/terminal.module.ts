import { FastifyInstance } from "fastify";
import { prisma } from "../../core/database.js";
import { TerminalService } from "./terminal.service.js";
import { registerTerminalRoutes } from "./terminal.routes.js";
import { registerVaultApiIntegrationRoutes } from "./terminal.routes.vault.js";
import { vaultServerService } from "../vault-server/vault-server.module.js";
import { logger } from "../../core/logger.js";

/**
 * Terminal module — registration, health, remote commands, EMV, firmware, vault API integration.
 */
export const terminalService = new TerminalService(prisma);

export function registerTerminalModule(app: FastifyInstance): void {
  registerTerminalRoutes(app, terminalService);
  registerVaultApiIntegrationRoutes(app, vaultServerService);
  logger.info("Terminal module registered with vault API integration");
}

export { TerminalService };
