"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.logger = void 0;
var pino_1 = __importDefault(require("pino"));
var index_js_1 = require("../config/index.js");
var isDev = index_js_1.config.app.env === "development";
exports.logger = (0, pino_1.default)({
    level: index_js_1.config.app.logLevel,
    transport: isDev
        ? {
            target: "pino-pretty",
            options: {
                colorize: true,
                translateTime: "SYS:yyyy-mm-dd HH:MM:ss.l",
                ignore: "pid,hostname",
            },
        }
        : undefined,
    base: {
        service: index_js_1.config.app.name,
        env: index_js_1.config.app.env,
    },
    serializers: {
        req: function (req) {
            var _a, _b;
            return ({
                method: req.method,
                url: req.url,
                headers: {
                    "content-type": (_a = req.headers) === null || _a === void 0 ? void 0 : _a["content-type"],
                    "accept-language": (_b = req.headers) === null || _b === void 0 ? void 0 : _b["accept-language"],
                },
                remoteAddress: req.remoteAddress,
            });
        },
        res: function (res) { return ({
            statusCode: res.statusCode,
        }); },
    },
});
