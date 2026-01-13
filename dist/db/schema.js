"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.auditLogs = exports.memoryItems = exports.memberships = exports.users = exports.organizations = exports.visibilityEnum = exports.memoryTypeEnum = exports.userRoleEnum = void 0;
const drizzle_orm_1 = require("drizzle-orm");
const pg_core_1 = require("drizzle-orm/pg-core");
// Custom type for pgvector
const vector = (0, pg_core_1.customType)({
    dataType() {
        return 'vector(1536)';
    },
    toDriver(value) {
        return `[${value.join(',')}]`;
    },
    fromDriver(value) {
        if (typeof value !== 'string')
            return [];
        return value.substring(1, value.length - 1).split(',').map(Number);
    }
});
exports.userRoleEnum = (0, pg_core_1.pgEnum)('user_role', ['admin', 'member', 'viewer']);
exports.memoryTypeEnum = (0, pg_core_1.pgEnum)('memory_type', ['document', 'note', 'entity', 'event', 'system']);
exports.visibilityEnum = (0, pg_core_1.pgEnum)('memory_visibility', ['private', 'org', 'public']);
exports.organizations = (0, pg_core_1.pgTable)('organizations', {
    id: (0, pg_core_1.uuid)('id').primaryKey().defaultRandom(),
    name: (0, pg_core_1.text)('name').notNull(),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow().notNull(),
});
exports.users = (0, pg_core_1.pgTable)('users', {
    id: (0, pg_core_1.uuid)('id').primaryKey().defaultRandom(),
    email: (0, pg_core_1.text)('email').notNull().unique(),
    name: (0, pg_core_1.text)('name'),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow().notNull(),
});
exports.memberships = (0, pg_core_1.pgTable)('memberships', {
    userId: (0, pg_core_1.uuid)('user_id').notNull().references(() => exports.users.id, { onDelete: 'cascade' }),
    orgId: (0, pg_core_1.uuid)('org_id').notNull().references(() => exports.organizations.id, { onDelete: 'cascade' }),
    role: (0, exports.userRoleEnum)('role').notNull().default('member'),
}, (table) => ({
    pk: (0, pg_core_1.primaryKey)({ columns: [table.userId, table.orgId] }),
}));
exports.memoryItems = (0, pg_core_1.pgTable)('memory_items', {
    id: (0, pg_core_1.uuid)('id').primaryKey().defaultRandom(),
    orgId: (0, pg_core_1.uuid)('org_id').notNull().references(() => exports.organizations.id, { onDelete: 'cascade' }),
    userId: (0, pg_core_1.uuid)('user_id').references(() => exports.users.id, { onDelete: 'set null' }),
    visibility: (0, exports.visibilityEnum)('visibility').notNull().default('private'),
    type: (0, exports.memoryTypeEnum)('type').notNull().default('note'),
    namespace: (0, pg_core_1.text)('namespace'),
    content: (0, pg_core_1.text)('content').notNull(),
    embedding: vector('embedding'),
    metadata: (0, pg_core_1.jsonb)('metadata').$type().default({}).notNull(),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow().notNull(),
}, (table) => ({
    embeddingIndex: (0, drizzle_orm_1.sql) `CREATE INDEX IF NOT EXISTS memory_items_embedding_idx ON ${table} USING hnsw (embedding vector_cosine_ops)`,
    // Strict integrity: the author must be a member of the organization
    membershipFk: (0, pg_core_1.foreignKey)({
        columns: [table.userId, table.orgId],
        foreignColumns: [exports.memberships.userId, exports.memberships.orgId],
    }).onDelete('set null'),
}));
exports.auditLogs = (0, pg_core_1.pgTable)('audit_logs', {
    id: (0, pg_core_1.uuid)('id').primaryKey().defaultRandom(),
    orgId: (0, pg_core_1.uuid)('org_id').notNull().references(() => exports.organizations.id),
    userId: (0, pg_core_1.uuid)('user_id').notNull().references(() => exports.users.id),
    action: (0, pg_core_1.text)('action').notNull(), // 'store', 'query', 'delete', 'update'
    memoryItemId: (0, pg_core_1.uuid)('memory_item_id').references(() => exports.memoryItems.id, { onDelete: 'set null' }),
    metadata: (0, pg_core_1.jsonb)('metadata').default({}).notNull(),
    timestamp: (0, pg_core_1.timestamp)('timestamp').defaultNow().notNull(),
});
//# sourceMappingURL=schema.js.map