"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createContext = createContext;
var solana_1 = require("../services/solana");
function createContext(request) {
    return {
        request: request,
        solana: (0, solana_1.getSolanaService)(),
        db: request.server.mongo.db,
    };
}
