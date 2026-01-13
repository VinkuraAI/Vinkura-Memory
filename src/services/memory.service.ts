import { sql, eq, and, or, inArray } from 'drizzle-orm';
import { DbClient } from '../db';
import { memoryItems } from '../db/schema';
import { AccessControl, UserContext } from '../security/access-control';
import { AuditService } from '../audit/audit.service';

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

export class MemoryService {
    private readonly security: AccessControl;
    private readonly audit: AuditService;

    constructor(
        private readonly db: DbClient,
        private readonly context: UserContext,
        private readonly embeddingProvider: EmbeddingProvider
    ) {
        this.security = new AccessControl(db);
        this.audit = new AuditService(db);
    }

    /**
     * Stores memory item. Enforces membership verification, org ownership, and audit logging.
     */
    async store(options: StoreOptions) {
        // 1. Structural Security: Verify user belongs to the org they are writing to
        const hasAccess = await this.security.verifyMembership(this.context.userId, this.context.orgId);
        if (!hasAccess) {
            throw new Error(`Unauthorized: User ${this.context.userId} is not a member of ${this.context.orgId}`);
        }

        const embedding = await this.embeddingProvider.getEmbedding(options.content);

        return await this.db.transaction(async (tx) => {
            const [item] = await tx.insert(memoryItems).values({
                orgId: this.context.orgId,
                userId: this.context.userId,
                content: options.content,
                type: options.type ?? 'note',
                visibility: options.visibility ?? 'private',
                namespace: options.namespace,
                metadata: options.metadata ?? {},
                embedding, // Custom pgvector type handles parameterization
            }).returning();

            await this.audit.log({
                orgId: this.context.orgId,
                userId: this.context.userId,
                action: 'store',
                memoryItemId: item.id,
                metadata: { type: options.type, visibility: options.visibility, namespace: options.namespace },
            });

            return item;
        });
    }

    /**
     * Queries memory with similarity search. 
     * Enforces tenant isolation and visibility rules by design.
     */
    async query(options: QueryOptions) {
        const queryVector = await this.embeddingProvider.getEmbedding(options.text);

        // Parameterized vector for safety. We format it as a string '[...]'
        // and ensure the SQL cast ::vector is present.
        const vectorParam = `[${queryVector.join(',')}]`;

        // Semantic search query with filters
        const results = await this.db.select({
            id: memoryItems.id,
            content: memoryItems.content,
            type: memoryItems.type,
            namespace: memoryItems.namespace,
            metadata: memoryItems.metadata,
            similarity: sql<number>`1 - (${memoryItems.embedding} <=> ${vectorParam}::vector)`
        })
            .from(memoryItems)
            .where(
                and(
                    eq(memoryItems.orgId, this.context.orgId),
                    options.namespace ? eq(memoryItems.namespace, options.namespace) : undefined,
                    options.minSimilarity ? sql`1 - (${memoryItems.embedding} <=> ${vectorParam}::vector) >= ${options.minSimilarity}` : undefined,
                    or(
                        inArray(memoryItems.visibility, ['org', 'public']),
                        and(
                            eq(memoryItems.visibility, 'private'),
                            eq(memoryItems.userId, this.context.userId)
                        )
                    )
                )
            )
            .orderBy(sql`${memoryItems.embedding} <=> ${vectorParam}::vector`)
            .limit(options.limit ?? 5);

        // Systematic auditing
        await this.audit.log({
            orgId: this.context.orgId,
            userId: this.context.userId,
            action: 'query',
            metadata: { textLength: options.text.length, resultCount: results.length, namespace: options.namespace }
        });

        return results;
    }
}
