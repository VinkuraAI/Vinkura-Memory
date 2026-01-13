import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { MemoryService } from '../../src/services/memory.service';
import { createDb, DbClient } from '../../src/db';
import * as schema from '../../src/db/schema';
import { sql } from 'drizzle-orm';
import * as dotenv from 'dotenv';
import { Pool } from 'pg';

dotenv.config();

const connectionString = process.env.DATABASE_URL || 'postgresql://vinkura_admin:vinkura_password@localhost:5432/vinkura_memory';

describe('Vinkura Memory Isolation (Integration)', () => {
    let db: DbClient;
    let pool: Pool;
    let isConnected = false;

    const mockEmbedding = {
        getEmbedding: async () => Array(1536).fill(0.1)
    };

    beforeAll(async () => {
        try {
            const setup = createDb(connectionString);
            db = setup.db;
            pool = setup.pool;

            // Simple ping to verify connection with a short timeout
            await db.execute(sql`SELECT 1`);
            isConnected = true;

            // Clean start
            await db.execute(sql`TRUNCATE organizations, users, memberships, memory_items, audit_logs CASCADE`);
        } catch (error) {
            console.warn('Postgres connection failed. Skipping integration tests.');
            isConnected = false;
        }
    });

    afterAll(async () => {
        if (pool) {
            await pool.end();
        }
    });

    it('should strictly enforce tenant isolation', async () => {
        if (!isConnected) return; // Skip if no DB

        const [orgA] = await db.insert(schema.organizations).values({ name: 'Apple' }).returning();
        const [userA] = await db.insert(schema.users).values({ email: 'tim@apple.com' }).returning();
        await db.insert(schema.memberships).values({ userId: userA.id, orgId: orgA.id, role: 'admin' });

        const [orgB] = await db.insert(schema.organizations).values({ name: 'Microsoft' }).returning();
        const [userB] = await db.insert(schema.users).values({ email: 'satya@ms.com' }).returning();
        await db.insert(schema.memberships).values({ userId: userB.id, orgId: orgB.id, role: 'admin' });

        const serviceA = new MemoryService(db, { userId: userA.id, orgId: orgA.id, role: 'admin' }, mockEmbedding);
        const serviceB = new MemoryService(db, { userId: userB.id, orgId: orgB.id, role: 'admin' }, mockEmbedding);

        await serviceA.store({ content: 'iPhone 18 plans', visibility: 'org' });
        const resultsForB = await serviceB.query({ text: 'iPhone' });

        expect(resultsForB.length).toBe(0);

        const resultsForA = await serviceA.query({ text: 'iPhone' });
        expect(resultsForA.length).toBe(1);
        expect(resultsForA[0].content).toBe('iPhone 18 plans');
    });

    it('should respect private visibility within the same org', async () => {
        if (!isConnected) return;

        const [org] = await db.insert(schema.organizations).values({ name: 'Google' }).returning();
        const [user1] = await db.insert(schema.users).values({ email: 'pichai@google.com' }).returning();
        const [user2] = await db.insert(schema.users).values({ email: 'engineer@google.com' }).returning();

        await db.insert(schema.memberships).values([
            { userId: user1.id, orgId: org.id, role: 'admin' },
            { userId: user2.id, orgId: org.id, role: 'member' }
        ]);

        const service1 = new MemoryService(db, { userId: user1.id, orgId: org.id, role: 'admin' }, mockEmbedding);
        const service2 = new MemoryService(db, { userId: user2.id, orgId: org.id, role: 'member' }, mockEmbedding);

        await service1.store({ content: 'My private salary info', visibility: 'private' });
        const results = await service2.query({ text: 'salary' });

        expect(results.length).toBe(0);
    });

    it('should prevent unauthorized writes at service level', async () => {
        if (!isConnected) return;

        const [orgC] = await db.insert(schema.organizations).values({ name: 'Netflix' }).returning();
        const [userC] = await db.insert(schema.users).values({ email: 'reed@netflix.com' }).returning();

        const service = new MemoryService(db, { userId: userC.id, orgId: orgC.id, role: 'admin' }, mockEmbedding);
        await expect(service.store({ content: 'Test' })).rejects.toThrow(/Unauthorized/);
    });
});
