"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OpenAIEmbeddingProvider = exports.MockEmbeddingProvider = void 0;
/**
 * Mock Embedding Provider for testing/demo
 * Returns a random vector of 1536 dimensions
 */
class MockEmbeddingProvider {
    async getEmbedding(text) {
        return Array.from({ length: 1536 }, () => Math.random());
    }
}
exports.MockEmbeddingProvider = MockEmbeddingProvider;
/**
 * OpenAI Embedding Provider (Placeholder)
 * Implement this using openai package
 */
class OpenAIEmbeddingProvider {
    constructor(apiKey) {
        this.apiKey = apiKey;
    }
    async getEmbedding(text) {
        // Logic for OpenAI API call
        console.log(`Getting embedding for: ${text.substring(0, 20)}...`);
        // This would be: 
        // const res = await openai.embeddings.create({ model: "text-embedding-3-small", input: text });
        // return res.data[0].embedding;
        return Array.from({ length: 1536 }, () => Math.random());
    }
}
exports.OpenAIEmbeddingProvider = OpenAIEmbeddingProvider;
//# sourceMappingURL=embeddings.js.map