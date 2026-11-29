"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatAmount = exports.toDecimal = exports.Decimal = void 0;
var decimal_js_1 = __importDefault(require("decimal.js"));
exports.Decimal = decimal_js_1.default;
/**
 * Configure Decimal.js for financial calculations.
 * High precision is critical for a payment switch.
 *
 * Precision: 28 significant digits (enough for crypto + fiat)
 * Rounding: ROUND_HALF_EVEN (banker's rounding — standard in finance)
 */
decimal_js_1.default.set({
    precision: 28,
    rounding: decimal_js_1.default.ROUND_HALF_EVEN,
});
/**
 * Helper: safely create a Decimal from a number, string, or Decimal.
 * Throws on invalid input to prevent silent financial errors.
 */
function toDecimal(value) {
    var d = new decimal_js_1.default(value);
    if (d.isNaN()) {
        throw new Error("Invalid decimal value: ".concat(value));
    }
    return d;
}
exports.toDecimal = toDecimal;
/**
 * Format a Decimal to a fixed string with given decimal places.
 * Used for ledger entries where consistency matters.
 */
function formatAmount(value, places) {
    if (places === void 0) { places = 4; }
    return toDecimal(value).toFixed(places);
}
exports.formatAmount = formatAmount;
