import { DbClient } from '../db';
import { UserContext } from '../security/access-control';
import { EmbeddingProvider } from '../sdk/embeddings';
export type StoreOptions = {
    content: string;
    type?: 'document' | 'note' | 'entity' | 'event' | 'system';
    visibility?: 'private' | 'org' | 'public';
    namespace?: string;
    metadata?: Record<string, any>;
};
export type QueryOptions = {
    text: string;
    namespace?: string;
    limit?: number;
    minSimilarity?: number;
};
export declare class MemoryService {
    private readonly db;
    private readonly context;
    private readonly embeddingProvider;
    private readonly security;
    private readonly audit;
    constructor(db: DbClient, context: UserContext, embeddingProvider: EmbeddingProvider);
    /**
     * Stores memory item. Enforces membership verification, org ownership, and audit logging.
     */
    store(options: StoreOptions): Promise<{
        id: string;
        createdAt: Date;
        userId: string | null;
        orgId: string;
        visibility: "private" | "org" | "public";
        type: "document" | "note" | "entity" | "event" | "system";
        namespace: string | null;
        content: string;
        embedding: number[] | null;
        metadata: Record<string, any>;
    }>;
    /**
     * Queries memory with similarity search.
     * Enforces tenant isolation and visibility rules by design.
     */
    query(options: QueryOptions): Promise<{
        id: string;
        content: string;
        type: "document" | "note" | "entity" | "event" | "system";
        namespace: string | null;
        metadata: Record<string, any>;
        similarity: number;
    }[]>;
}
//# sourceMappingURL=memory.service.d.ts.map