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
exports.fetchWiseIncomingTransfer = exports.ensureIncomingTransferSubscription = exports.ensureWiseWebhookSubscription = exports.listWiseWebhookSubscriptions = exports.verifyWiseWebhookSignature = exports.wiseWebhookPublicKey = exports.provisionWiseAccountDetails = exports.getWiseBalance = exports.wiseRequest = exports.isWiseProvisioningEnabled = void 0;
var crypto_1 = require("crypto");
var index_js_1 = require("../../config/index.js");
var logger_js_1 = require("../../core/logger.js");
/** True when Wise provisioning is enabled and the required credentials are present. */
function isWiseProvisioningEnabled() {
    return Boolean(index_js_1.config.wise.provisioningEnabled && index_js_1.config.wise.apiKey && index_js_1.config.wise.profileId);
}
exports.isWiseProvisioningEnabled = isWiseProvisioningEnabled;
function wiseBaseUrl() {
    return index_js_1.config.wise.environment === "live"
        ? index_js_1.config.wise.liveUrl
        : index_js_1.config.wise.sandboxUrl;
}
function wiseRequest(method, path, body) {
    return __awaiter(this, void 0, void 0, function () {
        var response, text;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0: return [4 /*yield*/, fetch("".concat(wiseBaseUrl()).concat(path), __assign(__assign({ method: method, headers: __assign({ Authorization: "Bearer ".concat(index_js_1.config.wise.apiKey), Accept: "application/json" }, (body === undefined ? {} : { "Content-Type": "application/json" })) }, (body === undefined ? {} : { body: JSON.stringify(body) })), { signal: AbortSignal.timeout(20000) }))];
                case 1:
                    response = _a.sent();
                    return [4 /*yield*/, response.text()];
                case 2:
                    text = _a.sent();
                    if (!response.ok) {
                        throw new Error("Wise ".concat(method, " ").concat(path, " failed (HTTP ").concat(response.status, "): ").concat(text.slice(0, 300)));
                    }
                    if (!text)
                        return [2 /*return*/, {}];
                    try {
                        return [2 /*return*/, JSON.parse(text)];
                    }
                    catch (_b) {
                        throw new Error("Wise ".concat(method, " ").concat(path, " returned a non-JSON response"));
                    }
                    return [2 /*return*/];
            }
        });
    });
}
exports.wiseRequest = wiseRequest;
function asRecord(value) {
    return value && typeof value === "object"
        ? value
        : {};
}
function text() {
    var values = [];
    for (var _i = 0; _i < arguments.length; _i++) {
        values[_i] = arguments[_i];
    }
    for (var _a = 0, values_1 = values; _a < values_1.length; _a++) {
        var value = values_1[_a];
        if (typeof value === "string" && value.trim())
            return value.trim();
        if (typeof value === "number")
            return String(value);
    }
    return undefined;
}
/** Depth-first search for the first value stored under any of the given keys. */
function deepFind(node, keys) {
    var record = asRecord(node);
    for (var _i = 0, _a = Object.entries(record); _i < _a.length; _i++) {
        var _b = _a[_i], key = _b[0], value = _b[1];
        if (keys.includes(key)) {
            var found = text(value);
            if (found)
                return found;
        }
    }
    for (var _c = 0, _d = Object.values(record); _c < _d.length; _c++) {
        var value = _d[_c];
        if (value && typeof value === "object") {
            var found = deepFind(value, keys);
            if (found)
                return found;
        }
    }
    return undefined;
}
/**
 * Wise returns receiving details as `receiveOptions[]` (LOCAL / INTERNATIONAL),
 * each holding a `details[]` array of `{ type, body }` entries such as
 * ACCOUNT_NUMBER, ROUTING_NUMBER, IBAN, SWIFT_CODE and ACCOUNT_HOLDER. Older
 * responses use flat `localDetails` / `internationalDetails` objects — both
 * shapes are supported, preferring the local option.
 */
function normalizeDetails(source) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r, _s, _t, _u, _v;
    var options = (Array.isArray(source.receiveOptions) ? source.receiveOptions : []).map(asRecord);
    var optionFor = function (name) {
        return options.find(function (option) { var _a; return ((_a = text(option.type)) === null || _a === void 0 ? void 0 : _a.toUpperCase()) === name; });
    };
    var selected = (_b = (_a = optionFor("LOCAL")) !== null && _a !== void 0 ? _a : optionFor("INTERNATIONAL")) !== null && _b !== void 0 ? _b : asRecord(options[0]);
    var fields = {};
    for (var _i = 0, _w = (Array.isArray(selected.details) ? selected.details : []).map(asRecord); _i < _w.length; _i++) {
        var entry = _w[_i];
        var key = (_c = text(entry.type)) === null || _c === void 0 ? void 0 : _c.toUpperCase();
        var value = text(entry.body);
        if (key && value && fields[key] === undefined)
            fields[key] = value;
    }
    var local = asRecord(source.localDetails);
    var international = asRecord(source.internationalDetails);
    return {
        type: (_d = text(selected.type, local.type, international.type)) !== null && _d !== void 0 ? _d : deepFind(source, ["type"]),
        iban: (_f = (_e = fields.IBAN) !== null && _e !== void 0 ? _e : text(international.iban)) !== null && _f !== void 0 ? _f : deepFind(source, ["iban"]),
        accountNumber: (_h = (_g = fields.ACCOUNT_NUMBER) !== null && _g !== void 0 ? _g : text(local.accountNumber)) !== null && _h !== void 0 ? _h : deepFind(source, ["accountNumber"]),
        routingNumber: (_k = (_j = fields.ROUTING_NUMBER) !== null && _j !== void 0 ? _j : text(local.routingNumber)) !== null && _k !== void 0 ? _k : deepFind(source, ["routingNumber"]),
        sortCode: (_m = (_l = fields.SORT_CODE) !== null && _l !== void 0 ? _l : text(local.sortCode)) !== null && _m !== void 0 ? _m : deepFind(source, ["sortCode"]),
        bankName: (_p = (_o = fields.BANK_NAME_AND_ADDRESS) !== null && _o !== void 0 ? _o : text(local.bankName, international.bankName)) !== null && _p !== void 0 ? _p : deepFind(source, ["bankName", "institutionName"]),
        swiftCode: (_r = (_q = fields.SWIFT_CODE) !== null && _q !== void 0 ? _q : text(international.swiftCode)) !== null && _r !== void 0 ? _r : deepFind(source, ["swiftCode", "swift", "bic"]),
        accountHolder: (_s = fields.ACCOUNT_HOLDER) !== null && _s !== void 0 ? _s : deepFind(source, ["accountHolder", "accountHolderName"]),
        accountType: (_u = (_t = fields.ACCOUNT_TYPE) !== null && _t !== void 0 ? _t : text(local.accountType)) !== null && _u !== void 0 ? _u : deepFind(source, ["accountType"]),
        country: (_v = deepFind(source, ["countryCode"])) !== null && _v !== void 0 ? _v : text(source.country),
    };
}
/** Reuses the profile's STANDARD balance for the currency, creating one if absent. */
function findOrCreateBalance(profileId, currency) {
    return __awaiter(this, void 0, void 0, function () {
        var balances, existing, existingId, created, createdId;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0: return [4 /*yield*/, wiseRequest("GET", "/v4/profiles/".concat(profileId, "/balances?types=STANDARD"))];
                case 1:
                    balances = _a.sent();
                    existing = Array.isArray(balances)
                        ? balances
                            .map(asRecord)
                            .find(function (balance) { var _a; return ((_a = text(balance.currency)) === null || _a === void 0 ? void 0 : _a.toUpperCase()) === currency; })
                        : undefined;
                    existingId = existing ? text(existing.id) : undefined;
                    if (existingId)
                        return [2 /*return*/, existingId];
                    return [4 /*yield*/, wiseRequest("POST", "/v3/profiles/".concat(profileId, "/balances"), { currency: currency, type: "STANDARD" })];
                case 2:
                    created = _a.sent();
                    createdId = text(created.id, created.balanceId);
                    if (!createdId) {
                        throw new Error("Wise did not return a balance id for ".concat(currency));
                    }
                    return [2 /*return*/, createdId];
            }
        });
    });
}
/**
 * Reads a currency's STANDARD balance (id + amount) so callers can preflight
 * outbound payouts against the funds actually held at Wise. Read-only — it does
 * not create a balance.
 */
function getWiseBalance(currency) {
    return __awaiter(this, void 0, void 0, function () {
        var balances, match, balanceId, amount;
        var _a;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    if (!isWiseProvisioningEnabled())
                        return [2 /*return*/, null];
                    return [4 /*yield*/, wiseRequest("GET", "/v4/profiles/".concat(index_js_1.config.wise.profileId, "/balances?types=STANDARD"))];
                case 1:
                    balances = _b.sent();
                    match = (Array.isArray(balances) ? balances : [])
                        .map(asRecord)
                        .find(function (balance) { var _a; return ((_a = text(balance.currency)) === null || _a === void 0 ? void 0 : _a.toUpperCase()) === currency.toUpperCase(); });
                    if (!match)
                        return [2 /*return*/, null];
                    balanceId = text(match.id);
                    if (!balanceId)
                        return [2 /*return*/, null];
                    amount = (_a = text(asRecord(match.amount).value, match.amount)) !== null && _a !== void 0 ? _a : "0";
                    return [2 /*return*/, { balanceId: balanceId, amount: amount }];
            }
        });
    });
}
exports.getWiseBalance = getWiseBalance;
/**
 * Provisions Wise receiving-account details (IBAN / local account number) for a
 * currency. Returns `null` when Wise provisioning is not configured so callers
 * can keep the local-only virtual-account behaviour.
 */
function provisionWiseAccountDetails(currency) {
    return __awaiter(this, void 0, void 0, function () {
        var profileId, targetAccountId, accountDetails, error_1, listed, match;
        var _a, _b;
        return __generator(this, function (_c) {
            switch (_c.label) {
                case 0:
                    if (!isWiseProvisioningEnabled())
                        return [2 /*return*/, null];
                    profileId = index_js_1.config.wise.profileId;
                    return [4 /*yield*/, findOrCreateBalance(profileId, currency)];
                case 1:
                    targetAccountId = _c.sent();
                    _c.label = 2;
                case 2:
                    _c.trys.push([2, 4, , 6]);
                    return [4 /*yield*/, wiseRequest("POST", "/v3/profiles/".concat(profileId, "/bank-details"), { targetAccountId: targetAccountId })];
                case 3:
                    accountDetails = _c.sent();
                    return [3 /*break*/, 6];
                case 4:
                    error_1 = _c.sent();
                    logger_js_1.logger.warn({ error: error_1, currency: currency }, "Wise bank-details creation failed; falling back to the account-details listing");
                    return [4 /*yield*/, wiseRequest("GET", "/v1/profiles/".concat(profileId, "/account-details"))];
                case 5:
                    listed = _c.sent();
                    match = (Array.isArray(listed) ? listed : [])
                        .map(asRecord)
                        .find(function (entry) {
                        var _a;
                        var code = (_a = text(asRecord(entry.currency).code, entry.currency)) === null || _a === void 0 ? void 0 : _a.toUpperCase();
                        return code === currency && entry.deprecated !== true;
                    });
                    if (!match)
                        throw error_1;
                    accountDetails = match;
                    return [3 /*break*/, 6];
                case 6: return [2 /*return*/, {
                        // Wise webhooks identify the destination by balance id, so that is what we
                        // store to match incoming funds back to this virtual account.
                        externalId: (_b = (_a = text(accountDetails.balanceId)) !== null && _a !== void 0 ? _a : text(accountDetails.id)) !== null && _b !== void 0 ? _b : null,
                        details: normalizeDetails(accountDetails),
                    }];
            }
        });
    });
}
exports.provisionWiseAccountDetails = provisionWiseAccountDetails;
/**
 * Wise's published webhook signing keys, so signature verification works
 * without extra configuration. See
 * https://docs.wise.com/guides/developer/webhooks/event-handling
 */
var WISE_PUBLISHED_WEBHOOK_KEYS = {
    live: "-----BEGIN PUBLIC KEY-----\nMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAvO8vXV+JksBzZAY6GhSO\nXdoTCfhXaaiZ+qAbtaDBiu2AGkGVpmEygFmWP4Li9m5+Ni85BhVvZOodM9epgW3F\nbA5Q1SexvAF1PPjX4JpMstak/QhAgl1qMSqEevL8cmUeTgcMuVWCJmlge9h7B1CS\nD4rtlimGZozG39rUBDg6Qt2K+P4wBfLblL0k4C4YUdLnpGYEDIth+i8XsRpFlogx\nCAFyH9+knYsDbR43UJ9shtc42Ybd40Afihj8KnYKXzchyQ42aC8aZ/h5hyZ28yVy\nOj3Vos0VdBIs/gAyJ/4yyQFCXYte64I7ssrlbGRaco4nKF3HmaNhxwyKyJafz19e\nHwIDAQAB\n-----END PUBLIC KEY-----",
    sandbox: "-----BEGIN PUBLIC KEY-----\nMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAwpb91cEYuyJNQepZAVfP\nZIlPZfNUefH+n6w9SW3fykqKu938cR7WadQv87oF2VuT+fDt7kqeRziTmPSUhqPU\nys/V2Q1rlfJuXbE+Gga37t7zwd0egQ+KyOEHQOpcTwKmtZ81ieGHynAQzsn1We3j\nwt760MsCPJ7GMT141ByQM+yW1Bx+4SG3IGjXWyqOWrcXsxAvIXkpUD/jK/L958Cg\nnZEgz0BSEh0QxYLITnW1lLokSx/dTianWPFEhMC9BgijempgNXHNfcVirg1lPSyg\nz7KqoKUN0oHqWLr2U1A+7kqrl6O2nx3CKs1bj1hToT1+p4kcMoHXA7kA+VBLUpEs\nVwIDAQAB\n-----END PUBLIC KEY-----",
};
/** RSA public key used to verify Wise webhook signatures (env override wins). */
function wiseWebhookPublicKey() {
    return (index_js_1.config.wise.webhookPublicKey || WISE_PUBLISHED_WEBHOOK_KEYS[index_js_1.config.wise.environment]);
}
exports.wiseWebhookPublicKey = wiseWebhookPublicKey;
/** Verifies Wise's `X-Signature-SHA256` header: base64 RSA-SHA256 of the raw body. */
function verifyWiseWebhookSignature(rawBody, signature) {
    try {
        return (0, crypto_1.verify)("RSA-SHA256", rawBody, (0, crypto_1.createPublicKey)(wiseWebhookPublicKey()), Buffer.from(signature, "base64"));
    }
    catch (error) {
        logger_js_1.logger.warn({ error: error }, "Wise webhook signature verification failed");
        return false;
    }
}
exports.verifyWiseWebhookSignature = verifyWiseWebhookSignature;
/** Wise event that carries multi-currency account credits and debits. */
var BALANCE_UPDATE_TRIGGER = "balances#update";
/** New unified incoming-transfer event (Wise 2026Q4 API) */
var INCOMING_TRANSFER_TRIGGER = "incoming-transfer#credited";
function normalizeSubscription(node) {
    var _a, _b, _c, _d, _e;
    var record = asRecord(node);
    var delivery = asRecord(record.delivery);
    return {
        id: (_a = text(record.id)) !== null && _a !== void 0 ? _a : null,
        name: (_b = text(record.name)) !== null && _b !== void 0 ? _b : null,
        triggerOn: (_c = text(record.trigger_on)) !== null && _c !== void 0 ? _c : null,
        url: (_d = text(delivery.url)) !== null && _d !== void 0 ? _d : null,
        version: (_e = text(delivery.version)) !== null && _e !== void 0 ? _e : null,
    };
}
function assertWiseSubscriptionsAvailable() {
    if (!isWiseProvisioningEnabled()) {
        throw new Error("Wise provisioning is not enabled or fully configured");
    }
}
/**
 * Lists the profile's webhook subscriptions. Wise only delivers
 * `balances#update` events once a matching subscription exists, so operators use
 * this to confirm the platform is actually wired up.
 */
function listWiseWebhookSubscriptions() {
    return __awaiter(this, void 0, void 0, function () {
        var listed;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    assertWiseSubscriptionsAvailable();
                    return [4 /*yield*/, wiseRequest("GET", "/v3/profiles/".concat(index_js_1.config.wise.profileId, "/subscriptions"))];
                case 1:
                    listed = _a.sent();
                    return [2 /*return*/, (Array.isArray(listed) ? listed : []).map(normalizeSubscription)];
            }
        });
    });
}
exports.listWiseWebhookSubscriptions = listWiseWebhookSubscriptions;
/**
 * Creates the `balances#update` subscription pointing at
 * `WISE_WEBHOOK_URL` unless one already targets that URL. Without this
 * subscription Wise has no callback URL and inbound balance credits are never
 * delivered, so no funds reach the ledger. Safe to call repeatedly.
 */
function ensureWiseWebhookSubscription() {
    return __awaiter(this, void 0, void 0, function () {
        var existing, created;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    assertWiseSubscriptionsAvailable();
                    if (!index_js_1.config.wise.webhookUrl) {
                        throw new Error("WISE_WEBHOOK_URL is not configured");
                    }
                    return [4 /*yield*/, listWiseWebhookSubscriptions()];
                case 1:
                    existing = (_a.sent()).find(function (subscription) {
                        return subscription.triggerOn === BALANCE_UPDATE_TRIGGER &&
                            subscription.url === index_js_1.config.wise.webhookUrl;
                    });
                    if (existing)
                        return [2 /*return*/, { created: false, subscription: existing }];
                    return [4 /*yield*/, wiseRequest("POST", "/v3/profiles/".concat(index_js_1.config.wise.profileId, "/subscriptions"), {
                            name: "PrimeStack inbound balance credits",
                            trigger_on: BALANCE_UPDATE_TRIGGER,
                            delivery: {
                                version: index_js_1.config.wise.webhookDeliveryVersion,
                                url: index_js_1.config.wise.webhookUrl,
                            },
                        })];
                case 2:
                    created = _a.sent();
                    return [2 /*return*/, { created: true, subscription: normalizeSubscription(created) }];
            }
        });
    });
}
exports.ensureWiseWebhookSubscription = ensureWiseWebhookSubscription;
/**
 * Ensures the NEW `incoming-transfer#credited` subscription exists.
 * This is the 2026Q4 unified event that covers SEPA, SWIFT, ACH, Faster
 * Payments — all rails in one webhook. Registers alongside the legacy
 * balances#update subscription so both are active during migration.
 */
function ensureIncomingTransferSubscription() {
    return __awaiter(this, void 0, void 0, function () {
        var existing, created;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    assertWiseSubscriptionsAvailable();
                    if (!index_js_1.config.wise.webhookUrl) {
                        throw new Error("WISE_WEBHOOK_URL is not configured");
                    }
                    return [4 /*yield*/, listWiseWebhookSubscriptions()];
                case 1:
                    existing = (_a.sent()).find(function (subscription) {
                        return subscription.triggerOn === INCOMING_TRANSFER_TRIGGER &&
                            subscription.url === index_js_1.config.wise.webhookUrl;
                    });
                    if (existing)
                        return [2 /*return*/, { created: false, subscription: existing }];
                    return [4 /*yield*/, wiseRequest("POST", "/v3/profiles/".concat(index_js_1.config.wise.profileId, "/subscriptions"), {
                            name: "PrimeStack incoming transfer credits (2026Q4)",
                            trigger_on: INCOMING_TRANSFER_TRIGGER,
                            delivery: {
                                version: index_js_1.config.wise.webhookDeliveryVersion,
                                url: index_js_1.config.wise.webhookUrl,
                            },
                        })];
                case 2:
                    created = _a.sent();
                    return [2 /*return*/, { created: true, subscription: normalizeSubscription(created) }];
            }
        });
    });
}
exports.ensureIncomingTransferSubscription = ensureIncomingTransferSubscription;
/**
 * Fetch a full incoming transfer resource from Wise using the
 * incoming_transfer_id provided in the webhook payload.
 * Returns null if Wise returns 404 (transfer not yet settled).
 */
function fetchWiseIncomingTransfer(incomingTransferId) {
    return __awaiter(this, void 0, void 0, function () {
        var result, error_2;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    assertWiseSubscriptionsAvailable();
                    _a.label = 1;
                case 1:
                    _a.trys.push([1, 3, , 4]);
                    return [4 /*yield*/, wiseRequest("GET", "/2026Q4/incoming-transfers/".concat(incomingTransferId))];
                case 2:
                    result = _a.sent();
                    return [2 /*return*/, normalizeIncomingTransfer(result)];
                case 3:
                    error_2 = _a.sent();
                    logger_js_1.logger.warn({ incomingTransferId: incomingTransferId, error: error_2 }, "Wise: failed to fetch incoming transfer");
                    return [2 /*return*/, null];
                case 4: return [2 /*return*/];
            }
        });
    });
}
exports.fetchWiseIncomingTransfer = fetchWiseIncomingTransfer;
function normalizeIncomingTransfer(raw) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r;
    var debtor = asRecord(raw.debtor);
    var creditor = asRecord(raw.creditor);
    var amounts = asRecord(raw.amounts);
    var credited = asRecord(amounts.credited);
    var debtorAcct = asRecord(debtor.account);
    var creditorAcct = asRecord(creditor.account);
    var debtorAgent = asRecord(debtor.agent);
    return {
        id: (_a = text(raw.id)) !== null && _a !== void 0 ? _a : "",
        reconciliationReference: (_b = text(raw.reconciliationReference)) !== null && _b !== void 0 ? _b : null,
        profileId: (_c = text(raw.profileId)) !== null && _c !== void 0 ? _c : null,
        balanceId: (_d = text(raw.balanceId)) !== null && _d !== void 0 ? _d : null,
        state: (_e = text(raw.state)) !== null && _e !== void 0 ? _e : null,
        scheme: (_f = text(raw.scheme)) !== null && _f !== void 0 ? _f : null,
        endToEndId: (_g = text(raw.endToEndId)) !== null && _g !== void 0 ? _g : null,
        uetr: (_h = text(raw.uetr)) !== null && _h !== void 0 ? _h : null,
        creditedTime: (_j = text(raw.creditedTime)) !== null && _j !== void 0 ? _j : null,
        debtorName: (_k = text(debtor.name)) !== null && _k !== void 0 ? _k : null,
        debtorAccount: (_l = text(debtorAcct.number)) !== null && _l !== void 0 ? _l : null,
        debtorBic: (_m = text(debtorAgent.bic)) !== null && _m !== void 0 ? _m : null,
        creditorName: (_o = text(creditor.name)) !== null && _o !== void 0 ? _o : null,
        creditorAccount: (_p = text(creditorAcct.number)) !== null && _p !== void 0 ? _p : null,
        currency: (_q = text(credited.currency)) !== null && _q !== void 0 ? _q : null,
        amount: credited.value !== undefined ? String(credited.value) : null,
        reference: (_r = text(raw.unstructuredReference)) !== null && _r !== void 0 ? _r : null,
    };
}
