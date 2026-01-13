import { sql } from 'drizzle-orm';
import {
    pgTable,
    uuid,
    text,
    timestamp,
    jsonb,
    primaryKey,
    pgEnum,
    customType,
    foreignKey
} from 'drizzle-orm/pg-core';

// Custom type for pgvector
const vector = customType<{ data: number[] }>({
    dataType() {
        return 'vector(1536)';
    },
    toDriver(value: number[]) {
        return `[${value.join(',')}]`;
    },
    fromDriver(value: unknown) {
        if (typeof value !== 'string') return [];
        return value.substring(1, value.length - 1).split(',').map(Number);
    }
});

export const userRoleEnum = pgEnum('user_role', ['admin', 'member', 'viewer']);
export const memoryTypeEnum = pgEnum('memory_type', ['document', 'note', 'entity', 'event', 'system']);
export const visibilityEnum = pgEnum('memory_visibility', ['private', 'org', 'public']);

export const organizations = pgTable('organizations', {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const users = pgTable('users', {
    id: uuid('id').primaryKey().defaultRandom(),
    email: text('email').notNull().unique(),
    name: text('name'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const memberships = pgTable('memberships', {
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    orgId: uuid('org_id').notNull().references(() => organizations.id, { onDelete: 'cascade' }),
    role: userRoleEnum('role').notNull().default('member'),
}, (table) => ({
    pk: primaryKey({ columns: [table.userId, table.orgId] }),
}));

export const memoryItems = pgTable('memory_items', {
    id: uuid('id').primaryKey().defaultRandom(),
    orgId: uuid('org_id').notNull().references(() => organizations.id, { onDelete: 'cascade' }),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    visibility: visibilityEnum('visibility').notNull().default('private'),
    type: memoryTypeEnum('type').notNull().default('note'),
    namespace: text('namespace'),
    content: text('content').notNull(),
    embedding: vector('embedding'),
    metadata: jsonb('metadata').$type<Record<string, any>>().default({}).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
    embeddingIndex: sql`CREATE INDEX IF NOT EXISTS memory_items_embedding_idx ON ${table} USING hnsw (embedding vector_cosine_ops)`,
    // Strict integrity: the author must be a member of the organization
    membershipFk: foreignKey({
        columns: [table.userId, table.orgId],
        foreignColumns: [memberships.userId, memberships.orgId],
    }).onDelete('set null'),
}));

export const auditLogs = pgTable('audit_logs', {
    id: uuid('id').primaryKey().defaultRandom(),
    orgId: uuid('org_id').notNull().references(() => organizations.id),
    userId: uuid('user_id').notNull().references(() => users.id),
    action: text('action').notNull(), // 'store', 'query', 'delete', 'update'
    memoryItemId: uuid('memory_item_id').references(() => memoryItems.id, { onDelete: 'set null' }),
    metadata: jsonb('metadata').default({}).notNull(),
    timestamp: timestamp('timestamp').defaultNow().notNull(),
});
