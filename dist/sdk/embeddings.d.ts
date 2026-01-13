export interface EmbeddingProvider {
    getEmbedding(text: string): Promise<number[]>;
}
/**
 * Mock Embedding Provider for testing/demo
 * Returns a random vector of 1536 dimensions
 */
export declare class MockEmbeddingProvider implements EmbeddingProvider {
    getEmbedding(text: string): Promise<number[]>;
}
/**
 * OpenAI Embedding Provider (Placeholder)
 * Implement this using openai package
 */
export declare class OpenAIEmbeddingProvider implements EmbeddingProvider {
    private apiKey;
    constructor(apiKey: string);
    getEmbedding(text: string): Promise<number[]>;
}
//# sourceMappingURL=embeddings.d.ts.map