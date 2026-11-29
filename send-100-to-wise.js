"use strict";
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
var wise_outbound_js_1 = require("./src/modules/wallet/wise-outbound.js");
var database_js_1 = require("./src/core/database.js");
var user = { id: 'admin-user-001', role: 'SUPER_ADMIN', merchantId: null };
function main() {
    return __awaiter(this, void 0, void 0, function () {
        var recipient, result, error_1;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    console.log('=== SENDING $100 TO WISE VIRTUAL ACCOUNT ===');
                    recipient = {
                        accountHolderName: 'PRIMESTACK TECHNOLOGIES LLC',
                        routingNumber: '084009519',
                        accountNumber: '343612919064346',
                        country: 'US',
                        address: {
                            firstLine: '1 Letterman Drive',
                            city: 'San Francisco',
                            state: 'CA',
                            postCode: '94129',
                            country: 'US'
                        }
                    };
                    _a.label = 1;
                case 1:
                    _a.trys.push([1, 3, , 4]);
                    return [4 /*yield*/, (0, wise_outbound_js_1.executeWisePayout)({
                            amount: '100',
                            currency: 'USD',
                            reference: 'FUND-LOAD-2026-001',
                            description: 'Fund load to Wise virtual account',
                            recipient: recipient,
                            postedBy: user.id
                        })];
                case 2:
                    result = _a.sent();
                    console.log('=== SUCCESS ===');
                    console.log('Wise Transfer ID:', result.wiseTransferId);
                    console.log('Reference:', result.reference);
                    console.log('Amount:', result.amount, result.currency);
                    console.log('Journal Entry:', result.journalEntryRef);
                    console.log('Message:', result.message);
                    return [3 /*break*/, 4];
                case 3:
                    error_1 = _a.sent();
                    console.error('=== ERROR ===');
                    console.error('Type:', error_1.constructor.name);
                    console.error('Message:', error_1.message);
                    if (error_1.details) {
                        console.error('Details:', JSON.stringify(error_1.details, null, 2));
                    }
                    return [3 /*break*/, 4];
                case 4: return [2 /*return*/];
            }
        });
    });
}
main().finally(function () { return database_js_1.prisma.$disconnect(); });
