"use strict";
/**
 * Domain-specific error classes for PrimeStack Switch.
 * All errors extend AppError so the error handler plugin
 * can serialize them consistently with i18n support.
 */
var __extends = (this && this.__extends) || (function () {
    var extendStatics = function (d, b) {
        extendStatics = Object.setPrototypeOf ||
            ({ __proto__: [] } instanceof Array && function (d, b) { d.__proto__ = b; }) ||
            function (d, b) { for (var p in b) if (Object.prototype.hasOwnProperty.call(b, p)) d[p] = b[p]; };
        return extendStatics(d, b);
    };
    return function (d, b) {
        if (typeof b !== "function" && b !== null)
            throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() { this.constructor = d; }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.HmacSignatureError = exports.IpNotWhitelistedError = exports.AccountNotActiveError = exports.InsufficientFundsError = exports.UnbalancedEntryError = exports.LedgerError = exports.RateLimitError = exports.ConflictError = exports.ForbiddenError = exports.MfaInvalidError = exports.MfaRequiredError = exports.UnauthorizedError = exports.ValidationError = exports.NotFoundError = exports.AppError = void 0;
var AppError = /** @class */ (function (_super) {
    __extends(AppError, _super);
    function AppError(message, statusCode, code, details) {
        if (statusCode === void 0) { statusCode = 500; }
        if (code === void 0) { code = "INTERNAL_ERROR"; }
        var _this = _super.call(this, message) || this;
        _this.statusCode = statusCode;
        _this.code = code;
        _this.details = details;
        _this.name = _this.constructor.name;
        Error.captureStackTrace(_this, _this.constructor);
        return _this;
    }
    return AppError;
}(Error));
exports.AppError = AppError;
/** Resource not found — 404 */
var NotFoundError = /** @class */ (function (_super) {
    __extends(NotFoundError, _super);
    function NotFoundError(resource, id) {
        var message = id ? "".concat(resource, " not found: ").concat(id) : "".concat(resource, " not found");
        return _super.call(this, message, 404, "NOT_FOUND", { resource: resource, id: id }) || this;
    }
    return NotFoundError;
}(AppError));
exports.NotFoundError = NotFoundError;
/** Validation failed — 422 */
var ValidationError = /** @class */ (function (_super) {
    __extends(ValidationError, _super);
    function ValidationError(message, details) {
        return _super.call(this, message, 422, "VALIDATION_ERROR", details) || this;
    }
    return ValidationError;
}(AppError));
exports.ValidationError = ValidationError;
/** Authentication failed — 401 */
var UnauthorizedError = /** @class */ (function (_super) {
    __extends(UnauthorizedError, _super);
    function UnauthorizedError(message) {
        if (message === void 0) { message = "Authentication required"; }
        return _super.call(this, message, 401, "UNAUTHORIZED") || this;
    }
    return UnauthorizedError;
}(AppError));
exports.UnauthorizedError = UnauthorizedError;
/** A two-factor code is required to finish signing in — 401 */
var MfaRequiredError = /** @class */ (function (_super) {
    __extends(MfaRequiredError, _super);
    function MfaRequiredError(message) {
        if (message === void 0) { message = "Two-factor authentication code required"; }
        return _super.call(this, message, 401, "MFA_REQUIRED") || this;
    }
    return MfaRequiredError;
}(AppError));
exports.MfaRequiredError = MfaRequiredError;
/** The supplied two-factor code did not match — 401 */
var MfaInvalidError = /** @class */ (function (_super) {
    __extends(MfaInvalidError, _super);
    function MfaInvalidError(message) {
        if (message === void 0) { message = "Invalid two-factor authentication code"; }
        return _super.call(this, message, 401, "MFA_INVALID") || this;
    }
    return MfaInvalidError;
}(AppError));
exports.MfaInvalidError = MfaInvalidError;
/** Insufficient permissions — 403 */
var ForbiddenError = /** @class */ (function (_super) {
    __extends(ForbiddenError, _super);
    function ForbiddenError(message) {
        if (message === void 0) { message = "Insufficient permissions"; }
        return _super.call(this, message, 403, "FORBIDDEN") || this;
    }
    return ForbiddenError;
}(AppError));
exports.ForbiddenError = ForbiddenError;
/** Resource conflict — 409 */
var ConflictError = /** @class */ (function (_super) {
    __extends(ConflictError, _super);
    function ConflictError(message, details) {
        return _super.call(this, message, 409, "CONFLICT", details) || this;
    }
    return ConflictError;
}(AppError));
exports.ConflictError = ConflictError;
/** Rate limit exceeded — 429 */
var RateLimitError = /** @class */ (function (_super) {
    __extends(RateLimitError, _super);
    function RateLimitError(message) {
        if (message === void 0) { message = "Rate limit exceeded"; }
        return _super.call(this, message, 429, "RATE_LIMIT_EXCEEDED") || this;
    }
    return RateLimitError;
}(AppError));
exports.RateLimitError = RateLimitError;
/** Ledger-specific errors */
var LedgerError = /** @class */ (function (_super) {
    __extends(LedgerError, _super);
    function LedgerError(message, details) {
        return _super.call(this, message, 500, "LEDGER_ERROR", details) || this;
    }
    return LedgerError;
}(AppError));
exports.LedgerError = LedgerError;
/** Double-entry violation — debits do not equal credits */
var UnbalancedEntryError = /** @class */ (function (_super) {
    __extends(UnbalancedEntryError, _super);
    function UnbalancedEntryError(debits, credits) {
        var _this = _super.call(this, "Journal entry is unbalanced", { debits: debits, credits: credits }) || this;
        _this.code = "UNBALANCED_ENTRY";
        _this.statusCode = 422;
        return _this;
    }
    return UnbalancedEntryError;
}(LedgerError));
exports.UnbalancedEntryError = UnbalancedEntryError;
/** Account has insufficient funds for a debit */
var InsufficientFundsError = /** @class */ (function (_super) {
    __extends(InsufficientFundsError, _super);
    function InsufficientFundsError(accountCode, available, required) {
        var _this = _super.call(this, "Insufficient funds", { accountCode: accountCode, available: available, required: required }) || this;
        _this.code = "INSUFFICIENT_FUNDS";
        _this.statusCode = 422;
        return _this;
    }
    return InsufficientFundsError;
}(LedgerError));
exports.InsufficientFundsError = InsufficientFundsError;
/** Account is frozen or closed */
var AccountNotActiveError = /** @class */ (function (_super) {
    __extends(AccountNotActiveError, _super);
    function AccountNotActiveError(accountCode, status) {
        var _this = _super.call(this, "Account is not active", { accountCode: accountCode, status: status }) || this;
        _this.code = "ACCOUNT_NOT_ACTIVE";
        _this.statusCode = 422;
        return _this;
    }
    return AccountNotActiveError;
}(LedgerError));
exports.AccountNotActiveError = AccountNotActiveError;
/** IP not whitelisted — 403 */
var IpNotWhitelistedError = /** @class */ (function (_super) {
    __extends(IpNotWhitelistedError, _super);
    function IpNotWhitelistedError(ip) {
        return _super.call(this, "IP address not whitelisted", 403, "IP_NOT_WHITELISTED", { ip: ip }) || this;
    }
    return IpNotWhitelistedError;
}(AppError));
exports.IpNotWhitelistedError = IpNotWhitelistedError;
/** HMAC signature invalid — 401 */
var HmacSignatureError = /** @class */ (function (_super) {
    __extends(HmacSignatureError, _super);
    function HmacSignatureError(message) {
        if (message === void 0) { message = "Invalid HMAC signature"; }
        return _super.call(this, message, 401, "HMAC_INVALID") || this;
    }
    return HmacSignatureError;
}(AppError));
exports.HmacSignatureError = HmacSignatureError;
