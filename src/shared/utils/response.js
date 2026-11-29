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
Object.defineProperty(exports, "__esModule", { value: true });
exports.parsePagination = exports.sendPaginated = exports.sendNoContent = exports.sendCreated = exports.sendSuccess = void 0;
/**
 * Standardized API response helpers.
 * All route handlers should use these for consistent response shape.
 *
 * Success: { success: true, data: T, meta?: M }
 * Error:   handled by the error handler plugin
 */
function sendSuccess(reply, data, statusCode, meta) {
    if (statusCode === void 0) { statusCode = 200; }
    return reply.status(statusCode).send(__assign({ success: true, data: data }, (meta ? { meta: meta } : {})));
}
exports.sendSuccess = sendSuccess;
function sendCreated(reply, data, meta) {
    return sendSuccess(reply, data, 201, meta);
}
exports.sendCreated = sendCreated;
function sendNoContent(reply) {
    return reply.status(204).send();
}
exports.sendNoContent = sendNoContent;
function sendPaginated(reply, data, meta) {
    return reply.status(200).send({
        success: true,
        data: data,
        meta: meta,
    });
}
exports.sendPaginated = sendPaginated;
/** Parse pagination params from query string with safe defaults */
function parsePagination(query) {
    var _a, _b;
    var page = Math.max(1, parseInt(String((_a = query.page) !== null && _a !== void 0 ? _a : "1"), 10) || 1);
    var pageSize = Math.min(100, Math.max(1, parseInt(String((_b = query.pageSize) !== null && _b !== void 0 ? _b : "20"), 10) || 20));
    return {
        page: page,
        pageSize: pageSize,
        skip: (page - 1) * pageSize,
        take: pageSize,
    };
}
exports.parsePagination = parsePagination;
