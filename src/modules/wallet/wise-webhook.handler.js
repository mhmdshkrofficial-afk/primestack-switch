"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g;
    return g = { next: verb(0), "throw": verb(1), "return": verb(2) }, typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleWiseWebhook = exports.handleWiseIncomingTransferWebhook = exports.handleWiseBalanceWebhook = exports.ensurePlatformReserve = exports.ensureSupeFundingAccount = void 0;
var crypto_1 = require("crypto");
var decimal_js_1 = require("../../core/decimal.js");
var errors_js_1 = require("../../core/errors.js");
var logger_js_1 = require("../../core/logger.js");
var ledger_module_js_1 = require("../ledger/ledger.module.js");
var wise_virtual_account_js_1 = require("./wise-virtual-account.js");
/**
 * Platform's own Wise IBAN — PRIMESTACK TECHNOLOGIES LLC
 * BE19 9058 6159 3312 · TRWIBEB1XXX · Wise, Brussels
 *
 * Any inbound credit to this IBAN is automatically credited to
 * VAULT:LOUIS-CALTEN:EUR (or the appropriate vault account by currency).
 */
var PLATFORM_WISE_IBAN = "BE19905861593312"; // stripped of spaces
var PLATFORM_WISE_BIC = "TRWIBEB1XXX";
/**
 * Maps the currency of an inbound Wise payment to the vault account
 * it should credit. Falls back to PLATFORM:RESERVE if unmapped.
 */
function resolveVaultAccountByIban(iban, currency) {
    var _a;
    // If it hits our platform IBAN, route by currency into the vault
    var normalizedIban = iban.replace(/\s/g, "").toUpperCase();
    if (normalizedIban === PLATFORM_WISE_IBAN) {
        var vaultMap = {
            EUR: "VAULT:LOUIS-CALTEN:EUR",
            USD: "VAULT:LOUIS-CALTEN:USD",
            GBP: "VAULT:LOUIS-CALTEN:GBP",
            SGD: "VAULT:LOUIS-CALTEN:SGD",
            INR: "VAULT:LOUIS-CALTEN:INR",
        };
        return (_a = vaultMap[currency.toUpperCase()]) !== null && _a !== void 0 ? _a : "PLATFORM:RESERVE:".concat(currency.toUpperCase());
    }
    return "PLATFORM:RESERVE:".concat(currency.toUpperCase());
}
function asRecord(v) {
    return v && typeof v === "object" ? v : {};
}
function safeText(v) {
    if (typeof v === "string")
        return v.trim();
    if (typeof v === "number")
        return String(v);
    return "";
}
var SUPE_FUNDING_PREFIX = "SYSTEM-FUNDING";
function ensureSupeFundingAccount(prisma, currency) {
    return __awaiter(this, void 0, void 0, function () {
        var code, existing;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    code = "".concat(SUPE_FUNDING_PREFIX, "-").concat(currency);
                    return [4 /*yield*/, prisma.account.findUnique({ where: { code: code }, select: { code: true } })];
                case 1:
                    existing = _a.sent();
                    if (existing)
                        return [2 /*return*/, existing.code];
                    return [4 /*yield*/, prisma.account.create({
                            data: { code: code, name: "System funding (".concat(currency, ")"), type: "ASSET", subtype: "FUNDING", currency: currency },
                        })];
                case 2:
                    _a.sent();
                    return [2 /*return*/, code];
            }
        });
    });
}
exports.ensureSupeFundingAccount = ensureSupeFundingAccount;
function ensurePlatformReserve(prisma, currency) {
    return __awaiter(this, void 0, void 0, function () {
        var code, existing;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    code = "PLATFORM:RESERVE:".concat(currency);
                    return [4 /*yield*/, prisma.account.findUnique({ where: { code: code }, select: { type: true, subtype: true } })];
                case 1:
                    existing = _a.sent();
                    if (!existing) return [3 /*break*/, 4];
                    if (!(existing.type !== "LIABILITY" || existing.subtype !== "RESERVE")) return [3 /*break*/, 3];
                    return [4 /*yield*/, prisma.account.update({
                            where: { code: code },
                            data: { type: "LIABILITY", subtype: "RESERVE" },
                        })];
                case 2:
                    _a.sent();
                    _a.label = 3;
                case 3: return [2 /*return*/, code];
                case 4: return [4 /*yield*/, prisma.account.create({
                        data: { code: code, name: "Platform Reserve (".concat(currency, ")"), type: "LIABILITY", subtype: "RESERVE", currency: currency },
                    })];
                case 5:
                    _a.sent();
                    return [2 /*return*/, code];
            }
        });
    });
}
exports.ensurePlatformReserve = ensurePlatformReserve;
/**
 * Verifies a Wise webhook delivery and, when it represents a real balance
 * credit that maps to one of our virtual accounts, posts the double-entry
 * ledger entry and upserts an InboundPayment tracking record.
 *
 * Returns a structured result so the route handler can log and respond.
 */
function handleWiseBalanceWebhook(prisma, rawBody, signature, ip) {
    return __awaiter(this, void 0, void 0, function () {
        var event, data, transactionType, cause, amountBlock, rawAmount, currency, normalizedAmount, resource, balanceId, occurredAt, senderName, senderAccount, reference, endToEndId, virtualAccount, _a, journalRef, existingJournal, destAccountCode, merchantId, fundingCode;
        var _b, _c, _d;
        return __generator(this, function (_e) {
            switch (_e.label) {
                case 0:
                    // ── 1. Signature verification ────────────────
                    if (!signature) {
                        logger_js_1.logger.warn({ ip: ip }, "Wise webhook: missing X-Signature-SHA256 — rejected");
                        throw new errors_js_1.ValidationError("Missing X-Signature-SHA256 header");
                    }
                    if (!(0, wise_virtual_account_js_1.verifyWiseWebhookSignature)(rawBody, signature)) {
                        logger_js_1.logger.warn({ ip: ip }, "Wise webhook: RSA-SHA256 signature verification failed");
                        throw new errors_js_1.ValidationError("Wise webhook signature is invalid");
                    }
                    try {
                        event = JSON.parse(rawBody.toString("utf8"));
                    }
                    catch (_f) {
                        throw new errors_js_1.ValidationError("Wise webhook body is not valid JSON");
                    }
                    logger_js_1.logger.info({ eventType: event.event_type, cause: (_b = event.data) === null || _b === void 0 ? void 0 : _b.cause, transactionType: (_c = event.data) === null || _c === void 0 ? void 0 : _c.transaction_type }, "Wise webhook received");
                    data = asRecord(event.data);
                    transactionType = safeText(data.transaction_type).toUpperCase();
                    cause = safeText(data.cause);
                    if (event.event_type !== "balances#update") {
                        return [2 /*return*/, { received: true, credited: false, status: "IGNORED", message: "Event type ".concat(event.event_type, " ignored") }];
                    }
                    if (transactionType === "DEBIT") {
                        return [2 /*return*/, { received: true, credited: false, status: "IGNORED", message: "Debit event ignored" }];
                    }
                    amountBlock = asRecord(data.amount);
                    rawAmount = typeof amountBlock.value === "number" ? amountBlock.value : parseFloat(safeText(amountBlock.value));
                    currency = safeText(amountBlock.currency || asRecord(data.current_state).currency).toUpperCase();
                    if (!rawAmount || rawAmount <= 0 || !currency) {
                        return [2 /*return*/, { received: true, credited: false, status: "IGNORED", message: "Zero or missing amount — ignored" }];
                    }
                    normalizedAmount = new decimal_js_1.Decimal(rawAmount).toFixed(4);
                    resource = asRecord(data.resource);
                    balanceId = safeText(resource.id);
                    occurredAt = safeText(data.occurred_at) || new Date().toISOString();
                    senderName = safeText(data.sender_name);
                    senderAccount = safeText(data.sender_account);
                    reference = safeText(data.reference);
                    endToEndId = "WISE-" +
                        (0, crypto_1.createHash)("sha256")
                            .update("".concat(balanceId, ":").concat(occurredAt, ":").concat(normalizedAmount, ":").concat(currency))
                            .digest("hex")
                            .slice(0, 32)
                            .toUpperCase();
                    if (!balanceId) return [3 /*break*/, 2];
                    return [4 /*yield*/, prisma.virtualAccount.findFirst({
                            where: { externalId: balanceId, currency: currency, active: true },
                            include: {
                                wallet: {
                                    include: { account: true, merchant: { select: { id: true } } },
                                },
                            },
                        })];
                case 1:
                    _a = _e.sent();
                    return [3 /*break*/, 3];
                case 2:
                    _a = null;
                    _e.label = 3;
                case 3:
                    virtualAccount = _a;
                    journalRef = "SUPE-" +
                        (0, crypto_1.createHash)("sha256")
                            .update("wise:".concat(endToEndId))
                            .digest("hex")
                            .slice(0, 32)
                            .toUpperCase();
                    return [4 /*yield*/, prisma.journalEntry.findUnique({
                            where: { reference: journalRef },
                            select: { reference: true },
                        })];
                case 4:
                    existingJournal = _e.sent();
                    if (!existingJournal) return [3 /*break*/, 6];
                    logger_js_1.logger.info({ journalRef: journalRef, endToEndId: endToEndId }, "Wise webhook: duplicate event — already credited");
                    // Update the InboundPayment status to CREDITED if it somehow got missed.
                    return [4 /*yield*/, prisma.inboundPayment.upsert({
                            where: { endToEndId: endToEndId },
                            create: {
                                endToEndId: endToEndId,
                                status: "CREDITED",
                                amount: normalizedAmount,
                                currency: currency,
                                sender: senderName || null,
                                sourceFormat: "WISE_WEBHOOK",
                                source: "BANK_FEED",
                                journalEntryRef: journalRef,
                                creditedAt: new Date(),
                            },
                            update: { status: "CREDITED", journalEntryRef: journalRef },
                        })];
                case 5:
                    // Update the InboundPayment status to CREDITED if it somehow got missed.
                    _e.sent();
                    return [2 /*return*/, {
                            received: true,
                            credited: true,
                            status: "DUPLICATE",
                            journalEntryRef: journalRef,
                            message: "Already credited (journal: ".concat(journalRef, ")"),
                        }];
                case 6:
                    if (!(virtualAccount === null || virtualAccount === void 0 ? void 0 : virtualAccount.wallet)) return [3 /*break*/, 7];
                    destAccountCode = virtualAccount.wallet.account.code;
                    merchantId = (_d = virtualAccount.wallet.merchant) === null || _d === void 0 ? void 0 : _d.id;
                    return [3 /*break*/, 9];
                case 7: return [4 /*yield*/, ensurePlatformReserve(prisma, currency)];
                case 8:
                    // No matching virtual account — park in platform reserve.
                    destAccountCode = _e.sent();
                    logger_js_1.logger.warn({ balanceId: balanceId, currency: currency, endToEndId: endToEndId }, "Wise webhook: no virtual account matched — parking in platform reserve");
                    _e.label = 9;
                case 9: return [4 /*yield*/, ensureSupeFundingAccount(prisma, currency)];
                case 10:
                    fundingCode = _e.sent();
                    // ── 9. Post the double-entry ledger credit ──
                    return [4 /*yield*/, ledger_module_js_1.ledgerService.postEntry({
                            reference: journalRef,
                            entryType: "TRANSFER",
                            description: "Wise inbound: ".concat(cause || "INCOMING_PAYMENT", " \u2014 ").concat(senderName || "unknown sender", " \u2014 ").concat(reference || endToEndId),
                            source: "WISE_WEBHOOK",
                            postedBy: "wise:".concat(balanceId || "unknown"),
                            metadata: {
                                supeFormat: "WISE_WEBHOOK",
                                originalReference: reference || endToEndId,
                                endToEndId: endToEndId,
                                sender: senderName || null,
                                senderAccount: senderAccount || null,
                                currency: currency,
                                balanceId: balanceId,
                                occurredAt: occurredAt,
                                cause: cause,
                                transactionType: transactionType,
                                destination: destAccountCode,
                                ingestedAt: new Date().toISOString(),
                            },
                            lines: [
                                { accountCode: fundingCode, debit: normalizedAmount, credit: "0" },
                                { accountCode: destAccountCode, debit: "0", credit: normalizedAmount },
                            ],
                        })];
                case 11:
                    // ── 9. Post the double-entry ledger credit ──
                    _e.sent();
                    // ── 10. Upsert the InboundPayment tracking record ──
                    return [4 /*yield*/, prisma.inboundPayment.upsert({
                            where: { endToEndId: endToEndId },
                            create: {
                                endToEndId: endToEndId,
                                status: "CREDITED",
                                amount: normalizedAmount,
                                currency: currency,
                                sender: senderName || null,
                                senderAccount: senderAccount || null,
                                sourceFormat: "WISE_WEBHOOK",
                                source: "BANK_FEED",
                                journalEntryRef: journalRef,
                                merchantId: merchantId !== null && merchantId !== void 0 ? merchantId : null,
                                creditedAt: new Date(),
                                confirmedAt: new Date(),
                            },
                            update: {
                                status: "CREDITED",
                                journalEntryRef: journalRef,
                                creditedAt: new Date(),
                            },
                        })];
                case 12:
                    // ── 10. Upsert the InboundPayment tracking record ──
                    _e.sent();
                    if (!merchantId) return [3 /*break*/, 14];
                    return [4 /*yield*/, prisma.auditLog.create({
                            data: {
                                merchantId: merchantId,
                                action: "WISE_INBOUND_CREDITED",
                                entity: "InboundPayment",
                                entityId: journalRef,
                                ipAddress: ip,
                                after: {
                                    amount: normalizedAmount,
                                    currency: currency,
                                    endToEndId: endToEndId,
                                    balanceId: balanceId,
                                    cause: cause,
                                    senderName: senderName || null,
                                },
                            },
                        })];
                case 13:
                    _e.sent();
                    _e.label = 14;
                case 14:
                    logger_js_1.logger.info({ journalRef: journalRef, endToEndId: endToEndId, amount: normalizedAmount, currency: currency, cause: cause, destAccountCode: destAccountCode }, "Wise webhook: balance credit posted to ledger");
                    return [2 /*return*/, {
                            received: true,
                            credited: true,
                            status: "CREDITED",
                            journalEntryRef: journalRef,
                            amount: normalizedAmount,
                            currency: currency,
                            message: "".concat(normalizedAmount, " ").concat(currency, " credited from Wise (").concat(cause || "INCOMING_PAYMENT", ")"),
                        }];
            }
        });
    });
}
exports.handleWiseBalanceWebhook = handleWiseBalanceWebhook;
/**
 * Handle the new `incoming-transfer#credited` event (Wise 2026Q4 API).
 *
 * Flow:
 *   1. Verify RSA signature
 *   2. Extract incoming_transfer_id from payload
 *   3. Fetch full transfer resource from Wise API
 *   4. Resolve destination vault account from creditor IBAN + currency
 *   5. Post double-entry ledger entry (idempotent on transfer ID)
 *   6. Upsert InboundPayment tracking record
 */
function handleWiseIncomingTransferWebhook(prisma, rawBody, signature, ip) {
    return __awaiter(this, void 0, void 0, function () {
        var event, incomingTransferId, journalRef, existingJournal, transfer, currency, rawAmount, amount, normalizedAmount, creditorIban, destAccountCode, virtualAccount, fundingCode, destExists, endToEndId;
        var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m;
        return __generator(this, function (_o) {
            switch (_o.label) {
                case 0:
                    // ── 1. Signature verification ────────────────
                    if (!signature) {
                        logger_js_1.logger.warn({ ip: ip }, "Wise incoming-transfer webhook: missing X-Signature-SHA256");
                        throw new errors_js_1.ValidationError("Missing X-Signature-SHA256 header");
                    }
                    if (!(0, wise_virtual_account_js_1.verifyWiseWebhookSignature)(rawBody, signature)) {
                        logger_js_1.logger.warn({ ip: ip }, "Wise incoming-transfer webhook: RSA signature invalid");
                        throw new errors_js_1.ValidationError("Wise webhook signature is invalid");
                    }
                    try {
                        event = JSON.parse(rawBody.toString("utf8"));
                    }
                    catch (_p) {
                        throw new errors_js_1.ValidationError("Wise webhook body is not valid JSON");
                    }
                    incomingTransferId = (_a = event.data) === null || _a === void 0 ? void 0 : _a.incoming_transfer_id;
                    if (!incomingTransferId) {
                        return [2 /*return*/, {
                                received: true,
                                credited: false,
                                status: "IGNORED",
                                message: "incoming_transfer_id missing from payload",
                            }];
                    }
                    logger_js_1.logger.info({ incomingTransferId: incomingTransferId, eventType: event.event_type }, "Wise incoming-transfer webhook received");
                    journalRef = "WISE-IT-" + (0, crypto_1.createHash)("sha256")
                        .update(incomingTransferId)
                        .digest("hex")
                        .slice(0, 28)
                        .toUpperCase();
                    return [4 /*yield*/, prisma.journalEntry.findUnique({
                            where: { reference: journalRef },
                            select: { reference: true },
                        })];
                case 1:
                    existingJournal = _o.sent();
                    if (existingJournal) {
                        logger_js_1.logger.info({ journalRef: journalRef, incomingTransferId: incomingTransferId }, "Wise incoming-transfer: duplicate — already credited");
                        return [2 /*return*/, {
                                received: true,
                                credited: true,
                                status: "DUPLICATE",
                                journalEntryRef: journalRef,
                                message: "Already credited (journal: ".concat(journalRef, ")"),
                            }];
                    }
                    return [4 /*yield*/, (0, wise_virtual_account_js_1.fetchWiseIncomingTransfer)(incomingTransferId)];
                case 2:
                    transfer = _o.sent();
                    if (!transfer) {
                        logger_js_1.logger.warn({ incomingTransferId: incomingTransferId }, "Wise: could not fetch incoming transfer — will retry on next delivery");
                        return [2 /*return*/, {
                                received: true,
                                credited: false,
                                status: "IGNORED",
                                message: "Could not fetch transfer details from Wise — will retry",
                            }];
                    }
                    currency = ((_b = transfer.currency) !== null && _b !== void 0 ? _b : "EUR").toUpperCase();
                    rawAmount = (_c = transfer.amount) !== null && _c !== void 0 ? _c : "0";
                    amount = new decimal_js_1.Decimal(rawAmount);
                    if (!amount.isFinite() || amount.lte(0)) {
                        return [2 /*return*/, {
                                received: true,
                                credited: false,
                                status: "IGNORED",
                                message: "Invalid amount ".concat(rawAmount, " on incoming transfer ").concat(incomingTransferId),
                            }];
                    }
                    normalizedAmount = amount.toFixed(4);
                    creditorIban = (_d = transfer.creditorAccount) !== null && _d !== void 0 ? _d : "";
                    destAccountCode = resolveVaultAccountByIban(creditorIban, currency);
                    if (!transfer.balanceId) return [3 /*break*/, 4];
                    return [4 /*yield*/, prisma.virtualAccount.findFirst({
                            where: { externalId: transfer.balanceId, currency: currency, active: true },
                            include: { wallet: { include: { account: true } } },
                        })];
                case 3:
                    virtualAccount = _o.sent();
                    if (virtualAccount === null || virtualAccount === void 0 ? void 0 : virtualAccount.wallet) {
                        destAccountCode = virtualAccount.wallet.account.code;
                    }
                    _o.label = 4;
                case 4: return [4 /*yield*/, ensureSupeFundingAccount(prisma, currency)];
                case 5:
                    fundingCode = _o.sent();
                    return [4 /*yield*/, prisma.account.findUnique({
                            where: { code: destAccountCode },
                            select: { code: true },
                        })];
                case 6:
                    destExists = _o.sent();
                    if (!!destExists) return [3 /*break*/, 8];
                    return [4 /*yield*/, prisma.account.create({
                            data: {
                                code: destAccountCode,
                                name: "Vault: ".concat(destAccountCode),
                                type: "ASSET",
                                subtype: "VAULT",
                                currency: currency,
                                balance: 0,
                            },
                        })];
                case 7:
                    _o.sent();
                    _o.label = 8;
                case 8: 
                // ── 6. Post double-entry ledger entry ────────
                return [4 /*yield*/, ledger_module_js_1.ledgerService.postEntry({
                        reference: journalRef,
                        entryType: "TRANSFER",
                        description: "Wise ".concat((_e = transfer.scheme) !== null && _e !== void 0 ? _e : "inbound", ": ").concat((_f = transfer.debtorName) !== null && _f !== void 0 ? _f : "unknown sender", " \u2192 ").concat(currency, " ").concat(normalizedAmount, " \u2014 ").concat((_g = transfer.reconciliationReference) !== null && _g !== void 0 ? _g : incomingTransferId),
                        source: "WISE_INCOMING_TRANSFER",
                        postedBy: "wise:".concat(incomingTransferId),
                        metadata: {
                            incomingTransferId: incomingTransferId,
                            scheme: transfer.scheme,
                            state: transfer.state,
                            uetr: transfer.uetr,
                            endToEndId: transfer.endToEndId,
                            reconciliationReference: transfer.reconciliationReference,
                            debtorName: transfer.debtorName,
                            debtorAccount: transfer.debtorAccount,
                            debtorBic: transfer.debtorBic,
                            creditorIban: transfer.creditorAccount,
                            creditedTime: transfer.creditedTime,
                            reference: transfer.reference,
                            currency: currency,
                            destination: destAccountCode,
                            platformIban: PLATFORM_WISE_IBAN,
                            platformBic: PLATFORM_WISE_BIC,
                        },
                        lines: [
                            { accountCode: fundingCode, debit: normalizedAmount, credit: "0" },
                            { accountCode: destAccountCode, debit: "0", credit: normalizedAmount },
                        ],
                    })];
                case 9:
                    // ── 6. Post double-entry ledger entry ────────
                    _o.sent();
                    endToEndId = (_h = transfer.endToEndId) !== null && _h !== void 0 ? _h : "WISE-".concat(incomingTransferId);
                    return [4 /*yield*/, prisma.inboundPayment.upsert({
                            where: { endToEndId: endToEndId },
                            create: {
                                endToEndId: endToEndId,
                                status: "CREDITED",
                                amount: normalizedAmount,
                                currency: currency,
                                sender: (_j = transfer.debtorName) !== null && _j !== void 0 ? _j : null,
                                senderAccount: (_k = transfer.debtorAccount) !== null && _k !== void 0 ? _k : null,
                                sourceFormat: "WISE_INCOMING_TRANSFER",
                                source: "BANK_FEED",
                                journalEntryRef: journalRef,
                                creditedAt: new Date(),
                                confirmedAt: new Date(),
                            },
                            update: {
                                status: "CREDITED",
                                journalEntryRef: journalRef,
                                creditedAt: new Date(),
                            },
                        })];
                case 10:
                    _o.sent();
                    logger_js_1.logger.info({
                        journalRef: journalRef,
                        incomingTransferId: incomingTransferId,
                        scheme: transfer.scheme,
                        amount: normalizedAmount,
                        currency: currency,
                        debtorName: transfer.debtorName,
                        destAccount: destAccountCode,
                    }, "Wise incoming-transfer credited to vault");
                    return [2 /*return*/, {
                            received: true,
                            credited: true,
                            status: "CREDITED",
                            journalEntryRef: journalRef,
                            amount: normalizedAmount,
                            currency: currency,
                            message: "".concat(normalizedAmount, " ").concat(currency, " credited via Wise ").concat((_l = transfer.scheme) !== null && _l !== void 0 ? _l : "inbound", " from ").concat((_m = transfer.debtorName) !== null && _m !== void 0 ? _m : "unknown"),
                        }];
            }
        });
    });
}
exports.handleWiseIncomingTransferWebhook = handleWiseIncomingTransferWebhook;
/**
 * Main webhook dispatcher — routes to the correct handler based on event_type.
 * Handles both legacy `balances#update` and new `incoming-transfer#credited`.
 */
function handleWiseWebhook(prisma, rawBody, signature, ip) {
    return __awaiter(this, void 0, void 0, function () {
        var eventType, preview;
        var _a;
        return __generator(this, function (_b) {
            eventType = "unknown";
            try {
                preview = JSON.parse(rawBody.toString("utf8"));
                eventType = (_a = preview.event_type) !== null && _a !== void 0 ? _a : "unknown";
            }
            catch (_c) {
                throw new errors_js_1.ValidationError("Wise webhook body is not valid JSON");
            }
            if (eventType === "incoming-transfer#credited") {
                return [2 /*return*/, handleWiseIncomingTransferWebhook(prisma, rawBody, signature, ip)];
            }
            // Default: legacy balances#update handler
            return [2 /*return*/, handleWiseBalanceWebhook(prisma, rawBody, signature, ip)];
        });
    });
}
exports.handleWiseWebhook = handleWiseWebhook;
