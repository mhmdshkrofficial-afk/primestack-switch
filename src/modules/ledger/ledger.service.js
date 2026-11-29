"use strict";
var __makeTemplateObject = (this && this.__makeTemplateObject) || function (cooked, raw) {
    if (Object.defineProperty) { Object.defineProperty(cooked, "raw", { value: raw }); } else { cooked.raw = raw; }
    return cooked;
};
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
var __spreadArray = (this && this.__spreadArray) || function (to, from, pack) {
    if (pack || arguments.length === 2) for (var i = 0, l = from.length, ar; i < l; i++) {
        if (ar || !(i in from)) {
            if (!ar) ar = Array.prototype.slice.call(from, 0, i);
            ar[i] = from[i];
        }
    }
    return to.concat(ar || Array.prototype.slice.call(from));
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.LedgerService = void 0;
var decimal_js_1 = require("../../core/decimal.js");
var errors_js_1 = require("../../core/errors.js");
var logger_js_1 = require("../../core/logger.js");
/**
 * Ledger Service — Double-Entry Accounting Engine
 *
 * This is the financial core of PrimeStack Switch. Every transfer,
 * settlement, fee, chargeback, and adjustment writes immutable
 * journal entries through this service.
 *
 * Key guarantees:
 *   1. Double-entry: every entry has debits == credits (enforced)
 *   2. Atomicity: balance updates and entry creation happen in a single transaction
 *   3. Immutability: posted entries are never modified — reversals create new entries
 *   4. Insufficient funds: debits are rejected if available balance < debit amount
 *   5. Audit trail: every entry has a reference, source, and posted-by
 */
var LedgerService = /** @class */ (function () {
    function LedgerService(prisma) {
        this.prisma = prisma;
    }
    // ── Account Management ──────────────────────────
    LedgerService.prototype.createAccount = function (input) {
        return __awaiter(this, void 0, void 0, function () {
            var parent_1, account;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        if (!input.parentId) return [3 /*break*/, 2];
                        return [4 /*yield*/, this.prisma.account.findUnique({
                                where: { id: input.parentId },
                            })];
                    case 1:
                        parent_1 = _a.sent();
                        if (!parent_1) {
                            throw new errors_js_1.LedgerError("Parent account not found: ".concat(input.parentId));
                        }
                        _a.label = 2;
                    case 2: return [4 /*yield*/, this.prisma.account.create({
                            data: {
                                code: input.code,
                                name: input.name,
                                type: input.type,
                                subtype: input.subtype,
                                currency: input.currency,
                                parentId: input.parentId,
                                metadata: input.metadata,
                            },
                        })];
                    case 3:
                        account = _a.sent();
                        logger_js_1.logger.info({ accountCode: account.code, type: account.type }, "Ledger account created");
                        return [2 /*return*/, account];
                }
            });
        });
    };
    LedgerService.prototype.getAccount = function (accountCode) {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                return [2 /*return*/, this.prisma.account.findUnique({
                        where: { code: accountCode },
                        include: { parent: true, children: true },
                    })];
            });
        });
    };
    LedgerService.prototype.listAccounts = function () {
        return __awaiter(this, arguments, void 0, function (filters) {
            var accounts;
            if (filters === void 0) { filters = {}; }
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, this.prisma.account.findMany({
                            where: __assign(__assign(__assign({}, (filters.currency ? { currency: filters.currency.toUpperCase() } : {})), (filters.type ? { type: filters.type } : {})), (filters.status ? { status: filters.status } : {})),
                            orderBy: [{ currency: "asc" }, { code: "asc" }],
                        })];
                    case 1:
                        accounts = _a.sent();
                        return [2 /*return*/, accounts.map(function (account) { return ({
                                id: account.id,
                                account_number: account.code,
                                name: account.name,
                                account_type: account.type,
                                subtype: account.subtype,
                                currency: account.currency,
                                balance: account.balance.toString(),
                                held_balance: account.heldBalance.toString(),
                                available_balance: new decimal_js_1.Decimal(account.balance).minus(account.heldBalance).toString(),
                                status: account.status,
                                created_at: account.createdAt.toISOString(),
                                updated_at: account.updatedAt.toISOString(),
                            }); })];
                }
            });
        });
    };
    LedgerService.prototype.getBalance = function (accountCode) {
        return __awaiter(this, void 0, void 0, function () {
            var account, available;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, this.prisma.account.findUnique({
                            where: { code: accountCode },
                        })];
                    case 1:
                        account = _a.sent();
                        if (!account) {
                            throw new errors_js_1.LedgerError("Account not found: ".concat(accountCode));
                        }
                        available = new decimal_js_1.Decimal(account.balance).minus(account.heldBalance);
                        return [2 /*return*/, {
                                accountCode: account.code,
                                balance: account.balance.toString(),
                                heldBalance: account.heldBalance.toString(),
                                availableBalance: available.toString(),
                                currency: account.currency,
                                status: account.status,
                            }];
                }
            });
        });
    };
    // ── Journal Entry Posting ────────────────────────
    /**
     * Post a journal entry with double-entry validation.
     *
     * The entire operation is atomic:
     *   1. Validate debits == credits
     *   2. Check debit-normal accounts can cover debits that reduce their balance
     *   3. Create the entry (status: POSTED)
     *   4. Create all journal lines
     *   5. Update all account balances atomically
     *
     * If any step fails, the entire transaction rolls back.
     */
    LedgerService.prototype.postEntry = function (input) {
        return __awaiter(this, void 0, void 0, function () {
            var _a, totalDebits, totalCredits, lines, existing;
            var _this = this;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        _a = this.validateBalanced(input.lines), totalDebits = _a.totalDebits, totalCredits = _a.totalCredits, lines = _a.lines;
                        if (!totalDebits.equals(totalCredits)) {
                            throw new errors_js_1.UnbalancedEntryError(totalDebits.toString(), totalCredits.toString());
                        }
                        return [4 /*yield*/, this.prisma.journalEntry.findUnique({
                                where: { reference: input.reference },
                            })];
                    case 1:
                        existing = _b.sent();
                        if (existing) {
                            throw new errors_js_1.LedgerError("Journal entry reference already exists: ".concat(input.reference));
                        }
                        // ── Atomic posting within a transaction ──
                        return [2 /*return*/, this.prisma.$transaction(function (tx) { return __awaiter(_this, void 0, void 0, function () {
                                var accountMap, _i, lines_1, line, account, debit, debitReducesBalance, available, entry, _a, lines_2, line, account, debit, credit, balanceChange;
                                return __generator(this, function (_b) {
                                    switch (_b.label) {
                                        case 0: return [4 /*yield*/, this.resolveAccounts(tx, lines)];
                                        case 1:
                                            accountMap = _b.sent();
                                            // 2. Check sufficient funds for all debit lines
                                            for (_i = 0, lines_1 = lines; _i < lines_1.length; _i++) {
                                                line = lines_1[_i];
                                                account = accountMap.get(line.accountCode);
                                                if (account.status !== "ACTIVE") {
                                                    throw new errors_js_1.AccountNotActiveError(account.code, account.status);
                                                }
                                                debit = new decimal_js_1.Decimal(line.debit);
                                                debitReducesBalance = account.type !== "ASSET" && account.type !== "EXPENSE";
                                                if (debitReducesBalance && debit.greaterThan(0)) {
                                                    available = new decimal_js_1.Decimal(account.balance).minus(account.heldBalance);
                                                    if (available.lessThan(debit)) {
                                                        throw new errors_js_1.InsufficientFundsError(account.code, available.toString(), debit.toString());
                                                    }
                                                }
                                            }
                                            return [4 /*yield*/, tx.journalEntry.create({
                                                    data: {
                                                        reference: input.reference,
                                                        entryType: input.entryType,
                                                        description: input.description,
                                                        source: input.source,
                                                        status: "POSTED",
                                                        postedAt: new Date(),
                                                        postedBy: input.postedBy,
                                                        metadata: input.metadata,
                                                    },
                                                })];
                                        case 2:
                                            entry = _b.sent();
                                            _a = 0, lines_2 = lines;
                                            _b.label = 3;
                                        case 3:
                                            if (!(_a < lines_2.length)) return [3 /*break*/, 7];
                                            line = lines_2[_a];
                                            account = accountMap.get(line.accountCode);
                                            debit = new decimal_js_1.Decimal(line.debit);
                                            credit = new decimal_js_1.Decimal(line.credit);
                                            return [4 /*yield*/, tx.journalLine.create({
                                                    data: {
                                                        entryId: entry.id,
                                                        accountId: account.id,
                                                        debit: debit.toNumber(),
                                                        credit: credit.toNumber(),
                                                        currency: account.currency,
                                                    },
                                                })];
                                        case 4:
                                            _b.sent();
                                            balanceChange = this.computeBalanceChange(account.type, debit, credit);
                                            return [4 /*yield*/, this.updateAccountBalanceAtomic(tx, account.id, balanceChange)];
                                        case 5:
                                            _b.sent();
                                            _b.label = 6;
                                        case 6:
                                            _a++;
                                            return [3 /*break*/, 3];
                                        case 7:
                                            logger_js_1.logger.info({
                                                reference: entry.reference,
                                                entryType: entry.entryType,
                                                totalDebits: totalDebits.toString(),
                                                totalCredits: totalCredits.toString(),
                                                lineCount: lines.length,
                                            }, "Journal entry posted");
                                            // 5. Return entry with lines and accounts
                                            return [2 /*return*/, tx.journalEntry.findUnique({
                                                    where: { id: entry.id },
                                                    include: {
                                                        lines: {
                                                            include: { account: true },
                                                            orderBy: { createdAt: "asc" },
                                                        },
                                                    },
                                                })];
                                    }
                                });
                            }); })];
                }
            });
        });
    };
    /**
     * Reverse a posted journal entry by creating a mirror entry
     * that flips all debits and credits.
     *
     * The original entry's status changes to REVERSED.
     * A new REVERSAL entry is posted with reversed lines.
     */
    LedgerService.prototype.reverseEntry = function (input) {
        return __awaiter(this, void 0, void 0, function () {
            var original, reversalReference;
            var _this = this;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, this.prisma.journalEntry.findUnique({
                            where: { reference: input.reference },
                            include: { lines: { include: { account: true } } },
                        })];
                    case 1:
                        original = _a.sent();
                        if (!original) {
                            throw new errors_js_1.LedgerError("Journal entry not found: ".concat(input.reference));
                        }
                        if (original.status === "REVERSED") {
                            throw new errors_js_1.LedgerError("Entry already reversed: ".concat(input.reference));
                        }
                        if (original.status !== "POSTED") {
                            throw new errors_js_1.LedgerError("Cannot reverse entry with status: ".concat(original.status));
                        }
                        reversalReference = "REV-".concat(input.reference);
                        return [2 /*return*/, this.prisma.$transaction(function (tx) { return __awaiter(_this, void 0, void 0, function () {
                                var reversalEntry, _i, _a, line, originalDebit, originalCredit, balanceChange;
                                return __generator(this, function (_b) {
                                    switch (_b.label) {
                                        case 0: 
                                        // Mark original as reversed
                                        return [4 /*yield*/, tx.journalEntry.update({
                                                where: { id: original.id },
                                                data: { status: "REVERSED" },
                                            })];
                                        case 1:
                                            // Mark original as reversed
                                            _b.sent();
                                            return [4 /*yield*/, tx.journalEntry.create({
                                                    data: {
                                                        reference: reversalReference,
                                                        entryType: "REVERSAL",
                                                        description: "Reversal of ".concat(input.reference, ": ").concat(input.reason),
                                                        source: original.source,
                                                        status: "POSTED",
                                                        postedAt: new Date(),
                                                        postedBy: input.postedBy,
                                                        reversalOf: input.reference,
                                                    },
                                                })];
                                        case 2:
                                            reversalEntry = _b.sent();
                                            _i = 0, _a = original.lines;
                                            _b.label = 3;
                                        case 3:
                                            if (!(_i < _a.length)) return [3 /*break*/, 7];
                                            line = _a[_i];
                                            originalDebit = new decimal_js_1.Decimal(line.debit);
                                            originalCredit = new decimal_js_1.Decimal(line.credit);
                                            return [4 /*yield*/, tx.journalLine.create({
                                                    data: {
                                                        entryId: reversalEntry.id,
                                                        accountId: line.accountId,
                                                        debit: originalCredit.toNumber(), // flipped
                                                        credit: originalDebit.toNumber(), // flipped
                                                        currency: line.currency,
                                                    },
                                                })];
                                        case 4:
                                            _b.sent();
                                            balanceChange = this.computeBalanceChange(line.account.type, originalCredit, // flipped
                                            originalDebit);
                                            return [4 /*yield*/, this.updateAccountBalanceAtomic(tx, line.accountId, balanceChange)];
                                        case 5:
                                            _b.sent();
                                            _b.label = 6;
                                        case 6:
                                            _i++;
                                            return [3 /*break*/, 3];
                                        case 7:
                                            logger_js_1.logger.info({ originalRef: input.reference, reversalRef: reversalReference }, "Journal entry reversed");
                                            return [2 /*return*/, tx.journalEntry.findUnique({
                                                    where: { id: reversalEntry.id },
                                                    include: {
                                                        lines: {
                                                            include: { account: true },
                                                            orderBy: { createdAt: "asc" },
                                                        },
                                                    },
                                                })];
                                    }
                                });
                            }); })];
                }
            });
        });
    };
    /**
     * Hold funds — move amount from available balance to held balance.
     * Used for pending transactions (e.g. pre-authorization).
     */
    LedgerService.prototype.holdFunds = function (input) {
        return __awaiter(this, void 0, void 0, function () {
            var amount;
            var _this = this;
            return __generator(this, function (_a) {
                amount = new decimal_js_1.Decimal(input.amount);
                if (amount.isNaN() || amount.lte(0)) {
                    throw new errors_js_1.LedgerError("Invalid hold amount: ".concat(input.amount));
                }
                return [2 /*return*/, this.prisma.$transaction(function (tx) { return __awaiter(_this, void 0, void 0, function () {
                        var account, available, updated;
                        return __generator(this, function (_a) {
                            switch (_a.label) {
                                case 0: return [4 /*yield*/, tx.account.findUnique({
                                        where: { code: input.accountCode },
                                    })];
                                case 1:
                                    account = _a.sent();
                                    if (!account) {
                                        throw new errors_js_1.LedgerError("Account not found: ".concat(input.accountCode));
                                    }
                                    if (account.status !== "ACTIVE") {
                                        throw new errors_js_1.AccountNotActiveError(account.code, account.status);
                                    }
                                    available = new decimal_js_1.Decimal(account.balance).minus(account.heldBalance);
                                    if (available.lt(amount)) {
                                        throw new errors_js_1.InsufficientFundsError(account.code, available.toString(), amount.toString());
                                    }
                                    return [4 /*yield*/, tx.account.update({
                                            where: { id: account.id },
                                            data: {
                                                heldBalance: new decimal_js_1.Decimal(account.heldBalance).plus(amount).toNumber(),
                                            },
                                        })];
                                case 2:
                                    updated = _a.sent();
                                    logger_js_1.logger.info({ accountCode: account.code, heldAmount: amount.toString(), reference: input.reference }, "Funds held");
                                    return [2 /*return*/, {
                                            accountCode: account.code,
                                            heldAmount: amount.toString(),
                                            newHeldBalance: updated.heldBalance.toString(),
                                            availableBalance: new decimal_js_1.Decimal(updated.balance).minus(updated.heldBalance).toString(),
                                        }];
                            }
                        });
                    }); })];
            });
        });
    };
    /**
     * Release held funds — move amount back from held to available.
     * Used when a held transaction is cancelled or expires.
     */
    LedgerService.prototype.releaseFunds = function (accountCode, amount, reference) {
        return __awaiter(this, void 0, void 0, function () {
            var amt;
            var _this = this;
            return __generator(this, function (_a) {
                amt = new decimal_js_1.Decimal(amount);
                if (amt.isNaN() || amt.lte(0)) {
                    throw new errors_js_1.LedgerError("Invalid release amount: ".concat(amount));
                }
                return [2 /*return*/, this.prisma.$transaction(function (tx) { return __awaiter(_this, void 0, void 0, function () {
                        var account, updated;
                        return __generator(this, function (_a) {
                            switch (_a.label) {
                                case 0: return [4 /*yield*/, tx.account.findUnique({
                                        where: { code: accountCode },
                                    })];
                                case 1:
                                    account = _a.sent();
                                    if (!account) {
                                        throw new errors_js_1.LedgerError("Account not found: ".concat(accountCode));
                                    }
                                    if (new decimal_js_1.Decimal(account.heldBalance).lt(amt)) {
                                        throw new errors_js_1.LedgerError("Cannot release ".concat(amount, " \u2014 held balance is only ").concat(account.heldBalance));
                                    }
                                    return [4 /*yield*/, tx.account.update({
                                            where: { id: account.id },
                                            data: {
                                                heldBalance: new decimal_js_1.Decimal(account.heldBalance).minus(amt).toNumber(),
                                            },
                                        })];
                                case 2:
                                    updated = _a.sent();
                                    logger_js_1.logger.info({ accountCode: accountCode, releasedAmount: amt.toString(), reference: reference }, "Held funds released");
                                    return [2 /*return*/, {
                                            accountCode: accountCode,
                                            releasedAmount: amt.toString(),
                                            newHeldBalance: updated.heldBalance.toString(),
                                            availableBalance: new decimal_js_1.Decimal(updated.balance).minus(updated.heldBalance).toString(),
                                        }];
                            }
                        });
                    }); })];
            });
        });
    };
    LedgerService.prototype.getEntry = function (reference) {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                return [2 /*return*/, this.prisma.journalEntry.findUnique({
                        where: { reference: reference },
                        include: {
                            lines: {
                                include: { account: true },
                                orderBy: { createdAt: "asc" },
                            },
                        },
                    })];
            });
        });
    };
    LedgerService.prototype.listEntries = function (filters) {
        return __awaiter(this, void 0, void 0, function () {
            var where, _a, entries, total;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        where = {};
                        if (filters.entryType)
                            where.entryType = filters.entryType;
                        if (filters.status)
                            where.status = filters.status;
                        if (filters.source)
                            where.source = filters.source;
                        return [4 /*yield*/, Promise.all([
                                this.prisma.journalEntry.findMany({
                                    where: where,
                                    include: { lines: { include: { account: true } } },
                                    orderBy: { createdAt: "desc" },
                                    skip: (filters.page - 1) * filters.pageSize,
                                    take: filters.pageSize,
                                }),
                                this.prisma.journalEntry.count({ where: where }),
                            ])];
                    case 1:
                        _a = _b.sent(), entries = _a[0], total = _a[1];
                        return [2 /*return*/, {
                                data: entries,
                                meta: {
                                    page: filters.page,
                                    pageSize: filters.pageSize,
                                    total: total,
                                    totalPages: Math.ceil(total / filters.pageSize),
                                },
                            }];
                }
            });
        });
    };
    LedgerService.prototype.listAccountEntries = function (accountCode, page, pageSize) {
        return __awaiter(this, void 0, void 0, function () {
            var account, _a, lines, total;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0: return [4 /*yield*/, this.prisma.account.findUnique({
                            where: { code: accountCode },
                        })];
                    case 1:
                        account = _b.sent();
                        if (!account) {
                            throw new errors_js_1.LedgerError("Account not found: ".concat(accountCode));
                        }
                        return [4 /*yield*/, Promise.all([
                                this.prisma.journalLine.findMany({
                                    where: { accountId: account.id },
                                    include: { entry: true },
                                    orderBy: { createdAt: "desc" },
                                    skip: (page - 1) * pageSize,
                                    take: pageSize,
                                }),
                                this.prisma.journalLine.count({
                                    where: { accountId: account.id },
                                }),
                            ])];
                    case 2:
                        _a = _b.sent(), lines = _a[0], total = _a[1];
                        return [2 /*return*/, {
                                data: lines,
                                meta: {
                                    page: page,
                                    pageSize: pageSize,
                                    total: total,
                                    totalPages: Math.ceil(total / pageSize),
                                },
                            }];
                }
            });
        });
    };
    // ── Private Helpers ─────────────────────────────
    LedgerService.prototype.validateBalanced = function (lines) {
        var totalDebits = new decimal_js_1.Decimal(0);
        var totalCredits = new decimal_js_1.Decimal(0);
        for (var _i = 0, lines_3 = lines; _i < lines_3.length; _i++) {
            var line = lines_3[_i];
            var debit = new decimal_js_1.Decimal(line.debit);
            var credit = new decimal_js_1.Decimal(line.credit);
            if (debit.isNaN() || credit.isNaN()) {
                throw new errors_js_1.LedgerError("Invalid line amount: debit=".concat(line.debit, ", credit=").concat(line.credit));
            }
            if (debit.lt(0) || credit.lt(0)) {
                throw new errors_js_1.LedgerError("Negative amounts are not allowed in journal lines");
            }
            // A line should not have both debit and credit
            if (debit.gt(0) && credit.gt(0)) {
                throw new errors_js_1.LedgerError("Line for account ".concat(line.accountCode, " has both debit and credit \u2014 each line must be one or the other"));
            }
            totalDebits = totalDebits.plus(debit);
            totalCredits = totalCredits.plus(credit);
        }
        return { totalDebits: totalDebits, totalCredits: totalCredits, lines: lines };
    };
    LedgerService.prototype.resolveAccounts = function (tx, lines) {
        return __awaiter(this, void 0, void 0, function () {
            var codes, accounts, accountMap, _i, codes_1, code;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        codes = __spreadArray([], new Set(lines.map(function (l) { return l.accountCode; })), true);
                        return [4 /*yield*/, tx.account.findMany({
                                where: { code: { in: codes } },
                            })];
                    case 1:
                        accounts = _a.sent();
                        accountMap = new Map(accounts.map(function (a) { return [a.code, a]; }));
                        for (_i = 0, codes_1 = codes; _i < codes_1.length; _i++) {
                            code = codes_1[_i];
                            if (!accountMap.has(code)) {
                                throw new errors_js_1.LedgerError("Account not found: ".concat(code));
                            }
                        }
                        return [2 /*return*/, accountMap];
                }
            });
        });
    };
    /**
     * Compute the balance change for an account given its type.
     *
     * Accounting rules:
     *   ASSET/EXPENSE:  debit increases, credit decreases (normal balance is debit)
     *   LIABILITY/EQUITY/REVENUE: credit increases, debit decreases (normal balance is credit)
     */
    LedgerService.prototype.computeBalanceChange = function (accountType, debit, credit) {
        var isDebitNormal = accountType === "ASSET" || accountType === "EXPENSE";
        if (isDebitNormal) {
            return debit.minus(credit);
        }
        else {
            return credit.minus(debit);
        }
    };
    /**
     * Atomically update an account's balance.
     * Uses a conditional update to prevent negative balances under concurrency.
     */
    LedgerService.prototype.updateAccountBalanceAtomic = function (tx, accountId, change) {
        return __awaiter(this, void 0, void 0, function () {
            var absChange, result;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        if (!change.gte(0)) return [3 /*break*/, 2];
                        return [4 /*yield*/, tx.account.update({
                                where: { id: accountId },
                                data: { balance: { increment: change.toNumber() } },
                            })];
                    case 1:
                        _a.sent();
                        return [3 /*break*/, 4];
                    case 2:
                        absChange = change.abs();
                        return [4 /*yield*/, tx.$executeRaw(templateObject_1 || (templateObject_1 = __makeTemplateObject(["\n        UPDATE \"Account\"\n        SET \"balance\" = \"balance\" - ", "::numeric\n        WHERE \"id\" = ", "\n          AND (\"balance\" - \"heldBalance\" - ", "::numeric) >= 0\n      "], ["\n        UPDATE \"Account\"\n        SET \"balance\" = \"balance\" - ", "::numeric\n        WHERE \"id\" = ", "\n          AND (\"balance\" - \"heldBalance\" - ", "::numeric) >= 0\n      "])), absChange.toNumber(), accountId, absChange.toNumber())];
                    case 3:
                        result = _a.sent();
                        if (result === 0) {
                            throw new errors_js_1.InsufficientFundsError(accountId, "0", absChange.toString());
                        }
                        _a.label = 4;
                    case 4: return [2 /*return*/];
                }
            });
        });
    };
    return LedgerService;
}());
exports.LedgerService = LedgerService;
var templateObject_1;
