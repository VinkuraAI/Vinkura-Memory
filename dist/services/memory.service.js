"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MemoryService = void 0;
const drizzle_orm_1 = require("drizzle-orm");
const schema_1 = require("../db/schema");
const access_control_1 = require("../security/access-control");
const audit_service_1 = require("../audit/audit.service");
class MemoryService {
    constructor(db, context, embeddingProvider) {
        this.db = db;
        this.context = context;
        this.embeddingProvider = embeddingProvider;
        this.security = new access_control_1.AccessControl(db);
        this.audit = new audit_service_1.AuditService(db);
    }
    /**
     * Stores memory item. Enforces membership verification, org ownership, and audit logging.
     */
    async store(options) {
        // 1. Structural Security: Verify user belongs to the org they are writing to
        const hasAccess = await this.security.verifyMembership(this.context.userId, this.context.orgId);
        if (!hasAccess) {
            throw new Error(`Unauthorized: User ${this.context.userId} is not a member of ${this.context.orgId}`);
        }
        const embedding = await this.embeddingProvider.getEmbedding(options.content);
        return await this.db.transaction(async (tx) => {
            const [item] = await tx.insert(schema_1.memoryItems).values({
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
    async query(options) {
        const queryVector = await this.embeddingProvider.getEmbedding(options.text);
        // Parameterized vector for safety. We format it as a string '[...]'
        // and ensure the SQL cast ::vector is present.
        const vectorParam = `[${queryVector.join(',')}]`;
        // Semantic search query with filters
        const results = await this.db.select({
            id: schema_1.memoryItems.id,
            content: schema_1.memoryItems.content,
            type: schema_1.memoryItems.type,
            namespace: schema_1.memoryItems.namespace,
            metadata: schema_1.memoryItems.metadata,
            similarity: (0, drizzle_orm_1.sql) `1 - (${schema_1.memoryItems.embedding} <=> ${vectorParam}::vector)`
        })
            .from(schema_1.memoryItems)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(schema_1.memoryItems.orgId, this.context.orgId), options.namespace ? (0, drizzle_orm_1.eq)(schema_1.memoryItems.namespace, options.namespace) : undefined, options.minSimilarity ? (0, drizzle_orm_1.sql) `1 - (${schema_1.memoryItems.embedding} <=> ${vectorParam}::vector) >= ${options.minSimilarity}` : undefined, (0, drizzle_orm_1.or)((0, drizzle_orm_1.inArray)(schema_1.memoryItems.visibility, ['org', 'public']), (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(schema_1.memoryItems.visibility, 'private'), (0, drizzle_orm_1.eq)(schema_1.memoryItems.userId, this.context.userId)))))
            .orderBy((0, drizzle_orm_1.sql) `${schema_1.memoryItems.embedding} <=> ${vectorParam}::vector`)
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
exports.MemoryService = MemoryService;
//# sourceMappingURL=memory.service.js.map