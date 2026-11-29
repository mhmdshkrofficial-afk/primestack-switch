"use strict";
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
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
exports.executeWisePayout = void 0;
var crypto_1 = require("crypto");
var database_js_1 = require("../../core/database.js");
var index_js_1 = require("../../config/index.js");
var decimal_js_1 = require("../../core/decimal.js");
var errors_js_1 = require("../../core/errors.js");
var logger_js_1 = require("../../core/logger.js");
var ledger_module_js_1 = require("../ledger/ledger.module.js");
var crypto_js_1 = require("../../shared/utils/crypto.js");
var wise_virtual_account_js_1 = require("./wise-virtual-account.js");
var wise_webhook_handler_js_1 = require("./wise-webhook.handler.js");
/**
 * Wise outbound payout rail.
 *
 * Sends funds OUT of the platform's Wise balance to an external bank account.
 * This is the mirror of the inbound `balances#update` handler: an inbound credit
 * debits SYSTEM-FUNDING and credits PLATFORM:RESERVE, so an outbound payout
 * debits PLATFORM:RESERVE and credits SYSTEM-FUNDING.
 *
 * USD only, per the enabled rail.
 */
var SUPPORTED_PAYOUT_CURRENCY = "USD";
var MAX_PAYOUT_AMOUNT = "10000000";
function asRecord(value) {
    return value && typeof value === "object"
        ? value
        : {};
}
function safeText(value) {
    if (typeof value === "string")
        return value.trim();
    if (typeof value === "number")
        return String(value);
    return "";
}
function requireWiseProfileId() {
    if (!(0, wise_virtual_account_js_1.isWiseProvisioningEnabled)()) {
        throw new errors_js_1.ForbiddenError("Wise outbound payouts are not enabled or fully configured");
    }
    return index_js_1.config.wise.profileId;
}
/**
 * Builds the Wise recipient payload, choosing the recipient type from the
 * details supplied: a routing number means a US (ACH) recipient, a SWIFT code
 * means an international one.
 */
function buildRecipientPayload(recipient) {
    var _a, _b;
    var address = __assign({ country: recipient.address.country, city: recipient.address.city, firstLine: recipient.address.firstLine, postCode: recipient.address.postCode }, (recipient.address.state ? { state: recipient.address.state } : {}));
    if (recipient.routingNumber) {
        if (!recipient.accountNumber) {
            throw new errors_js_1.ValidationError("accountNumber is required for a US (ACH) recipient");
        }
        return {
            type: "aba",
            details: {
                abartn: recipient.routingNumber,
                accountNumber: recipient.accountNumber,
                accountType: (_a = recipient.accountType) !== null && _a !== void 0 ? _a : "CHECKING",
                address: address,
            },
        };
    }
    if (recipient.swiftCode) {
        var account = (_b = recipient.iban) !== null && _b !== void 0 ? _b : recipient.accountNumber;
        if (!account) {
            throw new errors_js_1.ValidationError("accountNumber or iban is required for an international (SWIFT) recipient");
        }
        return {
            type: "swift_code",
            details: {
                swiftCode: recipient.swiftCode,
                accountNumber: account,
                country: recipient.country,
                address: address,
            },
        };
    }
    throw new errors_js_1.ValidationError("A routingNumber (US ACH) or swiftCode (international) is required");
}
function createWiseRecipient(profileId, currency, recipient) {
    return __awaiter(this, void 0, void 0, function () {
        var _a, type, details, profileRef, created, id;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    _a = buildRecipientPayload(recipient), type = _a.type, details = _a.details;
                    profileRef = Number.isNaN(Number(profileId)) ? profileId : Number(profileId);
                    return [4 /*yield*/, (0, wise_virtual_account_js_1.wiseRequest)("POST", "/v2/accounts", {
                            profile: profileRef,
                            currency: currency,
                            type: type,
                            accountHolderName: recipient.accountHolderName,
                            ownedByCustomer: false,
                            details: details,
                        })];
                case 1:
                    created = _b.sent();
                    id = safeText(asRecord(created).id);
                    if (!id)
                        throw new errors_js_1.ValidationError("Wise did not return a recipient id");
                    return [2 /*return*/, id];
            }
        });
    });
}
function createWiseQuote(recipientId, currency, amount) {
    return __awaiter(this, void 0, void 0, function () {
        var quote, id;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0: return [4 /*yield*/, (0, wise_virtual_account_js_1.wiseRequest)("POST", "/v3/quotes", {
                        sourceCurrency: currency,
                        targetCurrency: currency,
                        sourceAmount: Number(amount),
                        targetAccount: recipientId,
                        payOut: "BANK_TRANSFER",
                        preferredPayIn: "BALANCE",
                    })];
                case 1:
                    quote = _a.sent();
                    id = safeText(asRecord(quote).id);
                    if (!id)
                        throw new errors_js_1.ValidationError("Wise did not return a quote id");
                    return [2 /*return*/, id];
            }
        });
    });
}
function createWiseTransfer(recipientId, quoteId, reference) {
    return __awaiter(this, void 0, void 0, function () {
        var transfer, id;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0: return [4 /*yield*/, (0, wise_virtual_account_js_1.wiseRequest)("POST", "/v1/transfers", {
                        targetAccount: recipientId,
                        quoteUuid: quoteId,
                        customerTransactionId: (0, crypto_1.randomUUID)(),
                        details: { reference: reference },
                    })];
                case 1:
                    transfer = _a.sent();
                    id = safeText(asRecord(transfer).id);
                    if (!id)
                        throw new errors_js_1.ValidationError("Wise did not return a transfer id");
                    return [2 /*return*/, id];
            }
        });
    });
}
/** Funds a queued transfer from the profile's Wise balance and returns its status. */
function fundWiseTransfer(profileId, transferId) {
    return __awaiter(this, void 0, void 0, function () {
        var funded;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0: return [4 /*yield*/, (0, wise_virtual_account_js_1.wiseRequest)("POST", "/v3/profiles/".concat(profileId, "/transfers/").concat(transferId, "/payments"), { type: "BALANCE" })];
                case 1:
                    funded = _a.sent();
                    return [2 /*return*/, safeText(asRecord(funded).status) || "PROCESSING"];
            }
        });
    });
}
/**
 * Executes a USD outbound payout from the platform's Wise balance to an
 * external bank account.
 *
 * Fail-closed ordering: the ledger debit is posted before any money leaves
 * Wise, and is reversed if Wise rejects the payout — so the books never record
 * a payout that did not happen, and money never leaves without a ledger record.
 */
function executeWisePayout(input) {
    return __awaiter(this, void 0, void 0, function () {
        var profileId, currency, amount, balance, reserveCode, fundingCode, reference, journalRef, recipientId, quoteId, transferId, wiseStatus, error_1, reverseError_1;
        var _a, _b, _c, _d;
        return __generator(this, function (_e) {
            switch (_e.label) {
                case 0:
                    profileId = requireWiseProfileId();
                    currency = ((_a = input.currency) !== null && _a !== void 0 ? _a : SUPPORTED_PAYOUT_CURRENCY).toUpperCase();
                    if (currency !== SUPPORTED_PAYOUT_CURRENCY) {
                        throw new errors_js_1.ValidationError("Only ".concat(SUPPORTED_PAYOUT_CURRENCY, " payouts are supported"));
                    }
                    amount = new decimal_js_1.Decimal(input.amount);
                    if (!amount.isFinite() || amount.lte(0)) {
                        throw new errors_js_1.ValidationError("Payout amount must be positive");
                    }
                    if (amount.gt(MAX_PAYOUT_AMOUNT)) {
                        throw new errors_js_1.ValidationError("Payout amount exceeds the maximum limit");
                    }
                    return [4 /*yield*/, (0, wise_virtual_account_js_1.getWiseBalance)(currency)];
                case 1:
                    balance = _e.sent();
                    if (!balance) {
                        throw new errors_js_1.ValidationError("No Wise ".concat(currency, " balance is available to pay from"));
                    }
                    if (new decimal_js_1.Decimal(balance.amount).lt(amount)) {
                        throw new errors_js_1.InsufficientFundsError("WISE:".concat(currency), balance.amount, amount.toString());
                    }
                    return [4 /*yield*/, (0, wise_webhook_handler_js_1.ensurePlatformReserve)(database_js_1.prisma, currency)];
                case 2:
                    reserveCode = _e.sent();
                    return [4 /*yield*/, (0, wise_webhook_handler_js_1.ensureSupeFundingAccount)(database_js_1.prisma, currency)];
                case 3:
                    fundingCode = _e.sent();
                    reference = (0, crypto_js_1.generateReference)("WPAY");
                    journalRef = "JE-".concat(reference);
                    // 1. Record the outflow first (fail-closed).
                    return [4 /*yield*/, ledger_module_js_1.ledgerService.postEntry({
                            reference: journalRef,
                            entryType: "PAYOUT",
                            description: (_b = input.description) !== null && _b !== void 0 ? _b : "Wise payout to ".concat(input.recipient.accountHolderName),
                            source: "WISE_PAYOUT",
                            postedBy: input.postedBy,
                            metadata: {
                                provider: "WISE",
                                recipient: input.recipient.accountHolderName,
                                currency: currency,
                                amount: amount.toString(),
                                externalReference: (_c = input.reference) !== null && _c !== void 0 ? _c : null,
                                wiseBalanceId: balance.balanceId,
                                initiatedAt: new Date().toISOString(),
                            },
                            lines: [
                                { accountCode: reserveCode, debit: amount.toString(), credit: "0" },
                                { accountCode: fundingCode, debit: "0", credit: amount.toString() },
                            ],
                        })];
                case 4:
                    // 1. Record the outflow first (fail-closed).
                    _e.sent();
                    _e.label = 5;
                case 5:
                    _e.trys.push([5, 10, , 15]);
                    return [4 /*yield*/, createWiseRecipient(profileId, currency, input.recipient)];
                case 6:
                    recipientId = _e.sent();
                    return [4 /*yield*/, createWiseQuote(recipientId, currency, amount.toString())];
                case 7:
                    quoteId = _e.sent();
                    return [4 /*yield*/, createWiseTransfer(recipientId, quoteId, (_d = input.reference) !== null && _d !== void 0 ? _d : reference)];
                case 8:
                    transferId = _e.sent();
                    return [4 /*yield*/, fundWiseTransfer(profileId, transferId)];
                case 9:
                    wiseStatus = _e.sent();
                    logger_js_1.logger.info({
                        reference: reference,
                        journalRef: journalRef,
                        amount: amount.toString(),
                        currency: currency,
                        recipientId: recipientId,
                        transferId: transferId,
                        wiseStatus: wiseStatus,
                    }, "Wise payout executed");
                    return [2 /*return*/, {
                            reference: reference,
                            status: "SENT",
                            currency: currency,
                            amount: amount.toString(),
                            wiseRecipientId: recipientId,
                            wiseQuoteId: quoteId,
                            wiseTransferId: transferId,
                            journalEntryRef: journalRef,
                            message: "".concat(amount.toString(), " ").concat(currency, " sent to ").concat(input.recipient.accountHolderName, " via Wise (").concat(wiseStatus, ")"),
                        }];
                case 10:
                    error_1 = _e.sent();
                    logger_js_1.logger.error({ err: error_1, reference: reference, journalRef: journalRef }, "Wise payout failed — reversing ledger entry");
                    _e.label = 11;
                case 11:
                    _e.trys.push([11, 13, , 14]);
                    return [4 /*yield*/, ledger_module_js_1.ledgerService.reverseEntry({
                            reference: journalRef,
                            reason: "Wise payout failed: ".concat(error_1 instanceof Error ? error_1.message : "unknown error"),
                            postedBy: input.postedBy,
                        })];
                case 12:
                    _e.sent();
                    return [3 /*break*/, 14];
                case 13:
                    reverseError_1 = _e.sent();
                    logger_js_1.logger.error({ err: reverseError_1, journalRef: journalRef }, "CRITICAL: failed to reverse ledger entry after Wise payout failure");
                    return [3 /*break*/, 14];
                case 14: throw error_1;
                case 15: return [2 /*return*/];
            }
        });
    });
}
exports.executeWisePayout = executeWisePayout;
