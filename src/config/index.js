"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r, _s, _t, _u, _v, _w, _x, _y, _z, _0, _1, _2, _3, _4, _5, _6, _7, _8, _9, _10, _11, _12, _13, _14, _15, _16, _17, _18, _19, _20, _21, _22, _23;
Object.defineProperty(exports, "__esModule", { value: true });
exports.config = void 0;
var dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
function required(key, fallback) {
    var _a;
    var value = (_a = process.env[key]) !== null && _a !== void 0 ? _a : fallback;
    if (value === undefined) {
        throw new Error("Missing required environment variable: ".concat(key));
    }
    return value;
}
function int(key, fallback) {
    var raw = process.env[key];
    if (raw === undefined || raw === "")
        return fallback;
    var parsed = parseInt(raw, 10);
    if (isNaN(parsed))
        throw new Error("Invalid integer for ".concat(key, ": ").concat(raw));
    return parsed;
}
function list(key, fallback) {
    var raw = process.env[key];
    if (!raw)
        return fallback;
    return raw.split(",").map(function (s) { return s.trim(); }).filter(Boolean);
}
function productionRequired(key) {
    var _a;
    var value = (_a = process.env[key]) === null || _a === void 0 ? void 0 : _a.trim();
    if (!value)
        throw new Error("Missing required environment variable in production: ".concat(key));
    return value;
}
function productionSecret(key) {
    var value = productionRequired(key);
    var weakValues = new Set([
        "dev-secret-change-in-production",
        "change-me-in-production-use-a-256-bit-key",
        "dev-secret-change-in-production-use-a-256-bit-key-please",
    ]);
    if (value.length < 32 || weakValues.has(value.toLowerCase()) || weakValues.has(value)) {
        throw new Error("Invalid weak value for ".concat(key, " in production"));
    }
    return value;
}
exports.config = {
    app: {
        name: required("APP_NAME", "primestack-global-server-network"),
        env: required("NODE_ENV", "development"),
        port: int("PORT", 9006),
        host: required("HOST", "0.0.0.0"),
        logLevel: required("LOG_LEVEL", "info"),
        trustedProxies: required("TRUSTED_PROXIES", "")
            .split(",")
            .map(function (value) { return value.trim(); })
            .filter(Boolean),
    },
    database: {
        url: required("DATABASE_URL", "postgresql://primestack:primestack@localhost:5432/primestack?schema=public"),
    },
    redis: {
        host: required("REDIS_HOST", "localhost"),
        port: int("REDIS_PORT", 6379),
        password: process.env.REDIS_PASSWORD || undefined,
        db: int("REDIS_DB", 0),
    },
    kafka: {
        /**
         * Event streaming backbone. Disabled by default: with no brokers configured
         * the publisher buffers events in-process so the API keeps working in dev.
         */
        enabled: required("KAFKA_ENABLED", "false").toLowerCase() === "true",
        brokers: list("KAFKA_BROKERS", []),
        clientId: required("KAFKA_CLIENT_ID", "primestack-switch"),
        groupId: required("KAFKA_GROUP_ID", "primestack-switch"),
        ssl: required("KAFKA_SSL", "false").toLowerCase() === "true",
        saslMechanism: ((_a = process.env.KAFKA_SASL_MECHANISM) === null || _a === void 0 ? void 0 : _a.trim()) || undefined,
        saslUsername: ((_b = process.env.KAFKA_SASL_USERNAME) === null || _b === void 0 ? void 0 : _b.trim()) || undefined,
        saslPassword: ((_c = process.env.KAFKA_SASL_PASSWORD) === null || _c === void 0 ? void 0 : _c.trim()) || undefined,
        /** How many undelivered events to retain in-process when Kafka is off. */
        bufferLimit: int("KAFKA_BUFFER_LIMIT", 500),
    },
    jwt: {
        secret: process.env.NODE_ENV === "production"
            ? productionSecret("JWT_SECRET")
            : required("JWT_SECRET", "dev-secret-change-in-production"),
        expiresIn: required("JWT_EXPIRES_IN", "24h"),
    },
    agentKyc: {
        pinPepper: ((_d = process.env.AGENT_PIN_PEPPER) === null || _d === void 0 ? void 0 : _d.trim()) ||
            (process.env.NODE_ENV === "production" ? undefined : "dev-agent-pin-pepper-change-in-production"),
        encryptionKey: ((_e = process.env.AGENT_KYC_ENCRYPTION_KEY) === null || _e === void 0 ? void 0 : _e.trim()) ||
            (process.env.NODE_ENV === "production" ? undefined : "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="),
    },
    hmac: {
        algorithm: required("HMAC_ALGORITHM", "sha256").trim().toLowerCase(),
        headerPrefix: required("HMAC_HEADER_PREFIX", "x-primestack").trim().toLowerCase(),
    },
    inboundWebhook: {
        /**
         * Shared secret for the inbound real-funds webhook. Left empty by default:
         * an unconfigured secret makes the webhook reject every request rather than
         * accept unsigned credits.
         */
        secret: (_g = (_f = process.env.INBOUND_WEBHOOK_SECRET) === null || _f === void 0 ? void 0 : _f.trim()) !== null && _g !== void 0 ? _g : "",
        maxTimestampDriftMs: int("INBOUND_WEBHOOK_MAX_TIMESTAMP_DRIFT_MS", 300000),
        /**
         * Ledger account that is debited when external funds are credited to a
         * terminal. It must be an ASSET account, because ASSET debits are the only
         * ones the ledger engine allows to go unbacked.
         */
        fundingAccountPrefix: required("INBOUND_FUNDING_ACCOUNT_PREFIX", "SYSTEM-FUNDING"),
    },
    /**
     * Outbound notice sent to a whitelisted sender's callback URL when the
     * operator pings it. Reuses the inbound webhook secret unless a dedicated
     * secret is supplied, so a single configured secret signs both directions.
     */
    t2tNotify: {
        secret: ((_h = process.env.T2T_NOTIFY_SECRET) === null || _h === void 0 ? void 0 : _h.trim()) ||
            ((_j = process.env.INBOUND_WEBHOOK_SECRET) === null || _j === void 0 ? void 0 : _j.trim()) ||
            "",
        timeoutMs: int("T2T_NOTIFY_TIMEOUT_MS", 5000),
    },
    rateLimit: {
        max: int("RATE_LIMIT_MAX", 100),
        window: int("RATE_LIMIT_WINDOW", 60),
    },
    i18n: {
        defaultLanguage: required("DEFAULT_LANGUAGE", "en"),
        supportedLanguages: list("SUPPORTED_LANGUAGES", ["en", "fr", "es", "ar", "pt"]),
    },
    s2s: {
        /**
         * 64-hex-char (32-byte) AES-256-GCM key for encrypting connection API secrets at rest.
         * Must be set via S2S_SECRET_KEY environment variable in production.
         */
        secretKey: process.env.NODE_ENV === "production"
            ? productionSecret("S2S_SECRET_KEY")
            : required("S2S_SECRET_KEY", "0000000000000000000000000000000000000000000000000000000000000000"),
    },
    cors: {
        origins: list("CORS_ORIGINS", process.env.NODE_ENV === "production" ? [] : ["http://localhost:9004", "http://localhost:9005", "http://localhost:9006"]),
    },
    wise: {
        enabled: required("WISE_VIRTUAL_ACCOUNTS_ENABLED", "false").toLowerCase() === "true",
        provisioningEnabled: required("WISE_VIRTUAL_ACCOUNT_PROVISIONING_ENABLED", "false").toLowerCase() === "true",
        apiKey: (_l = (_k = process.env.WISE_API_KEY) === null || _k === void 0 ? void 0 : _k.trim()) !== null && _l !== void 0 ? _l : "",
        profileId: (_o = (_m = process.env.WISE_PROFILE_ID) === null || _m === void 0 ? void 0 : _m.trim()) !== null && _o !== void 0 ? _o : "",
        environment: required("WISE_ENV", "sandbox").toLowerCase() === "live" ? "live" : "sandbox",
        liveUrl: ((_p = process.env.WISE_LIVE_URL) === null || _p === void 0 ? void 0 : _p.trim()) || "https://api.transferwise.com",
        sandboxUrl: ((_q = process.env.WISE_SANDBOX_URL) === null || _q === void 0 ? void 0 : _q.trim()) || "https://api.sandbox.transferwise.tech",
        webhookPublicKey: (_s = (_r = process.env.WISE_WEBHOOK_PUBLIC_KEY) === null || _r === void 0 ? void 0 : _r.trim().replace(/\\n/g, "\n")) !== null && _s !== void 0 ? _s : "",
        /**
         * Public HTTPS URL Wise delivers `balances#update` events to. It must be
         * reachable from the internet and must end in `/wise/webhook`.
         */
        webhookUrl: (_u = (_t = process.env.WISE_WEBHOOK_URL) === null || _t === void 0 ? void 0 : _t.trim()) !== null && _u !== void 0 ? _u : "",
        /**
         * `delivery.version` sent when the webhook subscription is created. It sets
         * the `schema_version` Wise stamps on every delivered event.
         */
        webhookDeliveryVersion: ((_v = process.env.WISE_WEBHOOK_DELIVERY_VERSION) === null || _v === void 0 ? void 0 : _v.trim()) || "4.0.0",
    },
    banks: {
        sg: {
            accountHolder: (_w = process.env.BANK_SG_ACCOUNT_HOLDER) !== null && _w !== void 0 ? _w : "",
            bankName: (_x = process.env.BANK_SG_BANK_NAME) !== null && _x !== void 0 ? _x : "",
            accountNumber: (_y = process.env.BANK_SG_ACCOUNT_NUMBER) !== null && _y !== void 0 ? _y : "",
            swiftBic: (_z = process.env.BANK_SG_SWIFT_BIC) !== null && _z !== void 0 ? _z : "",
            currency: (_0 = process.env.BANK_SG_CURRENCY) !== null && _0 !== void 0 ? _0 : "SGD",
            country: (_1 = process.env.BANK_SG_COUNTRY) !== null && _1 !== void 0 ? _1 : "SG",
        },
        in2: {
            accountHolder: (_2 = process.env.BANK_IN2_ACCOUNT_HOLDER) !== null && _2 !== void 0 ? _2 : "",
            bankName: (_3 = process.env.BANK_IN2_BANK_NAME) !== null && _3 !== void 0 ? _3 : "",
            accountNumber: (_4 = process.env.BANK_IN2_ACCOUNT_NUMBER) !== null && _4 !== void 0 ? _4 : "",
            merchantId: (_5 = process.env.BANK_IN2_MERCHANT_ID) !== null && _5 !== void 0 ? _5 : "",
            vpa: (_6 = process.env.BANK_IN2_VPA) !== null && _6 !== void 0 ? _6 : "",
            mobile: (_7 = process.env.BANK_IN2_MOBILE) !== null && _7 !== void 0 ? _7 : "",
            swiftBic: (_8 = process.env.BANK_IN2_SWIFT_BIC) !== null && _8 !== void 0 ? _8 : "ICICINBBCTS",
            currency: (_9 = process.env.BANK_IN2_CURRENCY) !== null && _9 !== void 0 ? _9 : "INR",
            country: (_10 = process.env.BANK_IN2_COUNTRY) !== null && _10 !== void 0 ? _10 : "IN",
            gateway: (_11 = process.env.BANK_IN2_GATEWAY) !== null && _11 !== void 0 ? _11 : "ICICI_EAZYPAY",
        },
    },
    stripe: {
        secretKey: (_13 = (_12 = process.env.STRIPE_SECRET_KEY) === null || _12 === void 0 ? void 0 : _12.trim()) !== null && _13 !== void 0 ? _13 : "",
        publishableKey: (_15 = (_14 = process.env.STRIPE_PUBLISHABLE_KEY) === null || _14 === void 0 ? void 0 : _14.trim()) !== null && _15 !== void 0 ? _15 : "",
        webhookSecret: (_17 = (_16 = process.env.STRIPE_WEBHOOK_SECRET) === null || _16 === void 0 ? void 0 : _16.trim()) !== null && _17 !== void 0 ? _17 : "",
        currency: ((_19 = (_18 = process.env.STRIPE_COLLECTION_CURRENCY) === null || _18 === void 0 ? void 0 : _18.trim()) !== null && _19 !== void 0 ? _19 : "EUR").toUpperCase(),
        statementDescriptor: (_21 = (_20 = process.env.STRIPE_STATEMENT_DESCRIPTOR) === null || _20 === void 0 ? void 0 : _20.trim()) !== null && _21 !== void 0 ? _21 : "PRIMESTACK TECH",
        destinationAccount: (_23 = (_22 = process.env.STRIPE_DESTINATION_ACCOUNT) === null || _22 === void 0 ? void 0 : _22.trim()) !== null && _23 !== void 0 ? _23 : "VAULT:LOUIS-CALTEN:EUR",
        /**
         * LOUIS CALTEN INTERNATIONAL LLP receiving account.
         * Banking Circle · DE96 2022 0800 0029 3844 95 · SXPYDEHH
         */
        receivingIban: "DE96202208000029384495",
        receivingBic: "SXPYDEHH",
        receivingName: "LOUIS CALTEN INTERNATIONAL LLP",
        receivingBank: "Banking Circle",
    },
};
