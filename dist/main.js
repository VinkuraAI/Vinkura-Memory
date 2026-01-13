"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const db_1 = require("./db");
const memory_service_1 = require("./services/memory.service");
const dotenv = __importStar(require("dotenv"));
dotenv.config();
async function bootstrap() {
    const { db, pool } = (0, db_1.createDb)(process.env.DATABASE_URL);
    // Sample User Context (usually extracted from JWT/Auth)
    const context = {
        userId: 'u_12345',
        orgId: 'org_apple',
        role: 'member'
    };
    // Mock embedding provider (e.g., using OpenAI or Gemini)
    const embeddingProvider = {
        getEmbedding: async (text) => {
            // In production: return await openai.embeddings.create(...)
            return Array(1536).fill(Math.random());
        }
    };
    const memory = new memory_service_1.MemoryService(db, context, embeddingProvider);
    // 1. Store memory
    console.log('Storing memory...');
    await memory.store({
        content: 'The secret project codename is "Starfall"',
        visibility: 'org',
        type: 'note',
        metadata: { urgency: 'high' }
    });
    // 2. Query memory
    console.log('Querying memory...');
    const results = await memory.query({
        text: 'What is the project codename?',
        limit: 3
    });
    console.log('Search Results:', results.map(r => ({
        content: r.content,
        similarity: r.similarity
    })));
    await pool.end();
}
if (require.main === module) {
    bootstrap().catch(console.error);
}
//# sourceMappingURL=main.js.map