export interface EmbeddingProvider {
    getEmbedding(text: string): Promise<number[]>;
}

/**
 * Mock Embedding Provider for testing/demo
 * Returns a random vector of 1536 dimensions
 */
export class MockEmbeddingProvider implements EmbeddingProvider {
    async getEmbedding(text: string): Promise<number[]> {
        return Array.from({ length: 1536 }, () => Math.random());
    }
}

/**
 * OpenAI Embedding Provider (Placeholder)
 * Implement this using openai package
 */
export class OpenAIEmbeddingProvider implements EmbeddingProvider {
    private apiKey: string;

    constructor(apiKey: string) {
        this.apiKey = apiKey;
    }

    async getEmbedding(text: string): Promise<number[]> {
        // Logic for OpenAI API call
        console.log(`Getting embedding for: ${text.substring(0, 20)}...`);
        // This would be: 
        // const res = await openai.embeddings.create({ model: "text-embedding-3-small", input: text });
        // return res.data[0].embedding;
        return Array.from({ length: 1536 }, () => Math.random());
    }
}
