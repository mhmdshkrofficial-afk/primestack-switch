"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.prisma = void 0;
var client_1 = require("@prisma/client");
var index_js_1 = require("../config/index.js");
var logger_js_1 = require("./logger.js");
/**
 * Prisma client singleton.
 * Used across all modules for database access.
 */
var prismaClient = new client_1.PrismaClient({
    log: index_js_1.config.app.env === "development" ? ["query", "warn", "error"] : ["warn", "error"],
});
prismaClient
    .$connect()
    .then(function () { return logger_js_1.logger.info("Database connected"); })
    .catch(function (err) { return logger_js_1.logger.fatal({ err: err }, "Failed to connect to database"); });
exports.prisma = prismaClient;
