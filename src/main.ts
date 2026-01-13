import { createDb } from './db';
import { MemoryService } from './services/memory.service';
import * as dotenv from 'dotenv';

dotenv.config();

async function bootstrap() {
    const { db, pool } = createDb(process.env.DATABASE_URL!);

    // Sample User Context (usually extracted from JWT/Auth)
    const context = {
        userId: 'u_12345',
        orgId: 'org_apple',
        role: 'member' as const
    };

    // Mock embedding provider (e.g., using OpenAI or Gemini)
    const embeddingProvider = {
        getEmbedding: async (text: string) => {
            // In production: return await openai.embeddings.create(...)
            return Array(1536).fill(Math.random());
        }
    };

    const memory = new MemoryService(db, context, embeddingProvider);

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
