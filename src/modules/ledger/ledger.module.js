"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LedgerService = exports.registerLedgerModule = exports.ledgerService = void 0;
var database_js_1 = require("../../core/database.js");
var ledger_service_js_1 = require("./ledger.service.js");
Object.defineProperty(exports, "LedgerService", { enumerable: true, get: function () { return ledger_service_js_1.LedgerService; } });
var ledger_routes_js_1 = require("./ledger.routes.js");
var logger_js_1 = require("../../core/logger.js");
/**
 * Ledger module — registers the service and routes.
 *
 * Exports the LedgerService instance so other modules can use it directly:
 *   import { ledgerService } from '../modules/ledger/ledger.module.js'
 */
exports.ledgerService = new ledger_service_js_1.LedgerService(database_js_1.prisma);
function registerLedgerModule(app) {
    (0, ledger_routes_js_1.registerLedgerRoutes)(app, exports.ledgerService);
    logger_js_1.logger.info("Ledger module registered");
}
exports.registerLedgerModule = registerLedgerModule;
