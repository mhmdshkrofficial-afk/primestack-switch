"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.holdFundsSchema = exports.reverseEntrySchema = exports.postEntrySchema = exports.journalLineSchema = exports.createAccountSchema = void 0;
var zod_1 = require("zod");
/**
 * Ledger type definitions and Zod schemas for validation.
 * The ledger is the foundation of the switch — every transfer,
 * settlement, fee, and adjustment flows through it.
 */
// ── Zod Schemas ──────────────────────────────────
exports.createAccountSchema = zod_1.z.object({
    code: zod_1.z.string().min(1).max(100),
    name: zod_1.z.string().min(1).max(255),
    type: zod_1.z.enum(["ASSET", "LIABILITY", "EQUITY", "REVENUE", "EXPENSE"]),
    subtype: zod_1.z.string().max(100).optional(),
    currency: zod_1.z.string().min(3).max(3).default("USD"),
    parentId: zod_1.z.string().uuid().optional(),
    metadata: zod_1.z.record(zod_1.z.unknown()).optional(),
});
exports.journalLineSchema = zod_1.z.object({
    accountCode: zod_1.z.string().min(1),
    debit: zod_1.z.union([zod_1.z.string(), zod_1.z.number()]).transform(function (v) { return String(v); }),
    credit: zod_1.z.union([zod_1.z.string(), zod_1.z.number()]).transform(function (v) { return String(v); }),
});
exports.postEntrySchema = zod_1.z.object({
    reference: zod_1.z.string().min(1).max(100),
    entryType: zod_1.z.enum([
        "TRANSFER",
        "SETTLEMENT",
        "FEE",
        "REVERSAL",
        "ADJUSTMENT",
        "CHARGEBACK",
        "REFUND",
        "PAYOUT",
    ]),
    description: zod_1.z.string().min(1).max(500),
    source: zod_1.z.string().max(50).optional(),
    lines: zod_1.z.array(exports.journalLineSchema).min(2, "A journal entry requires at least 2 lines"),
    postedBy: zod_1.z.string().max(100).optional(),
    metadata: zod_1.z.record(zod_1.z.unknown()).optional(),
});
exports.reverseEntrySchema = zod_1.z.object({
    reference: zod_1.z.string().min(1),
    reason: zod_1.z.string().min(1).max(500),
    postedBy: zod_1.z.string().max(100).optional(),
});
exports.holdFundsSchema = zod_1.z.object({
    accountCode: zod_1.z.string().min(1),
    amount: zod_1.z.union([zod_1.z.string(), zod_1.z.number()]).transform(function (v) { return String(v); }),
    reference: zod_1.z.string().min(1),
    description: zod_1.z.string().min(1).max(500).optional(),
    postedBy: zod_1.z.string().max(100).optional(),
});
