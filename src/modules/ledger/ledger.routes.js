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
exports.registerLedgerRoutes = void 0;
var types_js_1 = require("./types.js");
var response_js_1 = require("../../shared/utils/response.js");
var errors_js_1 = require("../../core/errors.js");
/**
 * Ledger REST routes.
 *
 * These are admin/internal routes (protected by JWT auth) used to
 * manage accounts and post journal entries. Business modules
 * (transfers, settlement, etc.) call the LedgerService directly
 * rather than going through HTTP.
 *
 * Base path: /ledger
 */
function registerLedgerRoutes(app, ledgerService) {
    var _this = this;
    var requireLedgerRole = function (roles) {
        return function (request, reply) { return __awaiter(_this, void 0, void 0, function () {
            var user;
            var _a;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0: return [4 /*yield*/, app.authenticate(request, reply)];
                    case 1:
                        _b.sent();
                        if (reply.sent)
                            return [2 /*return*/];
                        user = request.user;
                        if (!(user === null || user === void 0 ? void 0 : user.id))
                            throw new errors_js_1.UnauthorizedError();
                        if (!roles.includes((_a = user.role) !== null && _a !== void 0 ? _a : "")) {
                            throw new errors_js_1.ForbiddenError("Your admin role cannot access this ledger operation");
                        }
                        return [2 /*return*/];
                }
            });
        }); };
    };
    var readLedger = requireLedgerRole([
        "SUPER_ADMIN",
        "ADMIN",
        "OPERATOR",
        "REVIEWER",
        "READONLY",
    ]);
    var writeLedger = requireLedgerRole(["SUPER_ADMIN", "ADMIN"]);
    // ── Account Management ──────────────────────────
    app.get("/ledger/accounts", { preHandler: readLedger }, function (request, reply) { return __awaiter(_this, void 0, void 0, function () {
        var query, accounts;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    query = request.query;
                    return [4 /*yield*/, ledgerService.listAccounts({
                            currency: query.currency,
                            type: query.type,
                            status: query.status,
                        })];
                case 1:
                    accounts = _a.sent();
                    return [2 /*return*/, (0, response_js_1.sendSuccess)(reply, accounts)];
            }
        });
    }); });
    app.post("/ledger/accounts", { preHandler: writeLedger }, function (request, reply) { return __awaiter(_this, void 0, void 0, function () {
        var parsed, account;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    parsed = types_js_1.createAccountSchema.safeParse(request.body);
                    if (!parsed.success) {
                        throw new errors_js_1.ValidationError("Invalid account data", {
                            errors: parsed.error.errors,
                        });
                    }
                    return [4 /*yield*/, ledgerService.createAccount(parsed.data)];
                case 1:
                    account = _a.sent();
                    return [2 /*return*/, (0, response_js_1.sendCreated)(reply, account)];
            }
        });
    }); });
    app.get("/ledger/accounts/:code", { preHandler: readLedger }, function (request, reply) { return __awaiter(_this, void 0, void 0, function () {
        var code, account;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    code = request.params.code;
                    return [4 /*yield*/, ledgerService.getAccount(code)];
                case 1:
                    account = _a.sent();
                    if (!account) {
                        throw new errors_js_1.NotFoundError("Account", code);
                    }
                    return [2 /*return*/, (0, response_js_1.sendSuccess)(reply, account)];
            }
        });
    }); });
    app.get("/ledger/accounts/:code/balance", { preHandler: readLedger }, function (request, reply) { return __awaiter(_this, void 0, void 0, function () {
        var code, balance;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    code = request.params.code;
                    return [4 /*yield*/, ledgerService.getBalance(code)];
                case 1:
                    balance = _a.sent();
                    return [2 /*return*/, (0, response_js_1.sendSuccess)(reply, balance)];
            }
        });
    }); });
    // ── Journal Entries ─────────────────────────────
    app.post("/ledger/entries", { preHandler: writeLedger }, function (request, reply) { return __awaiter(_this, void 0, void 0, function () {
        var parsed, entry;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    parsed = types_js_1.postEntrySchema.safeParse(request.body);
                    if (!parsed.success) {
                        throw new errors_js_1.ValidationError("Invalid journal entry data", {
                            errors: parsed.error.errors,
                        });
                    }
                    return [4 /*yield*/, ledgerService.postEntry(parsed.data)];
                case 1:
                    entry = _a.sent();
                    return [2 /*return*/, (0, response_js_1.sendCreated)(reply, entry)];
            }
        });
    }); });
    app.get("/ledger/entries", { preHandler: readLedger }, function (request, reply) { return __awaiter(_this, void 0, void 0, function () {
        var _a, page, pageSize, query, result;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    _a = (0, response_js_1.parsePagination)(request.query), page = _a.page, pageSize = _a.pageSize;
                    query = request.query;
                    return [4 /*yield*/, ledgerService.listEntries({
                            entryType: query.entryType,
                            status: query.status,
                            source: query.source,
                            page: page,
                            pageSize: pageSize,
                        })];
                case 1:
                    result = _b.sent();
                    return [2 /*return*/, (0, response_js_1.sendPaginated)(reply, result.data, result.meta)];
            }
        });
    }); });
    app.get("/ledger/entries/:reference", { preHandler: readLedger }, function (request, reply) { return __awaiter(_this, void 0, void 0, function () {
        var reference, entry;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    reference = request.params.reference;
                    return [4 /*yield*/, ledgerService.getEntry(reference)];
                case 1:
                    entry = _a.sent();
                    if (!entry) {
                        throw new errors_js_1.NotFoundError("Journal entry", reference);
                    }
                    return [2 /*return*/, (0, response_js_1.sendSuccess)(reply, entry)];
            }
        });
    }); });
    app.post("/ledger/entries/:reference/reverse", { preHandler: writeLedger }, function (request, reply) { return __awaiter(_this, void 0, void 0, function () {
        var reference, parsed, reversal;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    reference = request.params.reference;
                    parsed = types_js_1.reverseEntrySchema.safeParse(__assign(__assign({}, request.body), { reference: reference }));
                    if (!parsed.success) {
                        throw new errors_js_1.ValidationError("Invalid reversal data", {
                            errors: parsed.error.errors,
                        });
                    }
                    return [4 /*yield*/, ledgerService.reverseEntry(parsed.data)];
                case 1:
                    reversal = _a.sent();
                    return [2 /*return*/, (0, response_js_1.sendSuccess)(reply, reversal, 201)];
            }
        });
    }); });
    // ── Fund Holds ──────────────────────────────────
    app.post("/ledger/accounts/:code/hold", { preHandler: writeLedger }, function (request, reply) { return __awaiter(_this, void 0, void 0, function () {
        var code, parsed, result;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    code = request.params.code;
                    parsed = types_js_1.holdFundsSchema.safeParse(__assign(__assign({}, request.body), { accountCode: code }));
                    if (!parsed.success) {
                        throw new errors_js_1.ValidationError("Invalid hold funds data", {
                            errors: parsed.error.errors,
                        });
                    }
                    return [4 /*yield*/, ledgerService.holdFunds(parsed.data)];
                case 1:
                    result = _a.sent();
                    return [2 /*return*/, (0, response_js_1.sendSuccess)(reply, result)];
            }
        });
    }); });
    app.post("/ledger/accounts/:code/release", { preHandler: writeLedger }, function (request, reply) { return __awaiter(_this, void 0, void 0, function () {
        var code, body, result;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    code = request.params.code;
                    body = request.body;
                    if (!(body === null || body === void 0 ? void 0 : body.amount) || !(body === null || body === void 0 ? void 0 : body.reference)) {
                        throw new errors_js_1.ValidationError("amount and reference are required");
                    }
                    return [4 /*yield*/, ledgerService.releaseFunds(code, body.amount, body.reference)];
                case 1:
                    result = _a.sent();
                    return [2 /*return*/, (0, response_js_1.sendSuccess)(reply, result)];
            }
        });
    }); });
    // ── Account Entry History ────────────────────────
    app.get("/ledger/accounts/:code/entries", { preHandler: readLedger }, function (request, reply) { return __awaiter(_this, void 0, void 0, function () {
        var code, _a, page, pageSize, result;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    code = request.params.code;
                    _a = (0, response_js_1.parsePagination)(request.query), page = _a.page, pageSize = _a.pageSize;
                    return [4 /*yield*/, ledgerService.listAccountEntries(code, page, pageSize)];
                case 1:
                    result = _b.sent();
                    return [2 /*return*/, (0, response_js_1.sendPaginated)(reply, result.data, result.meta)];
            }
        });
    }); });
}
exports.registerLedgerRoutes = registerLedgerRoutes;
