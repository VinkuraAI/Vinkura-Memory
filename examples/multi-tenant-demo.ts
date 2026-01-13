import { createDb } from '../src/db';
import { MemoryService } from '../src/services/memory.service';
import * as schema from '../src/db/schema';
import * as dotenv from 'dotenv';

dotenv.config();

/**
 * Vinkura Memory Showcase Demo
 * Demonstrates seamless multi-tenant isolation and developer experience.
 */
async function runShowcase() {
    const url = process.env.DATABASE_URL || 'postgresql://vinkura_admin:vinkura_password@localhost:5432/vinkura_memory';
    const { db, pool } = createDb(url);

    console.log('Starting Vinkura Memory Multi-Tenant Showcase...\n');

    try {
        const [apple] = await db.insert(schema.organizations).values({ name: 'Apple Inc.' }).returning();
        const [msft] = await db.insert(schema.organizations).values({ name: 'Microsoft Corp' }).returning();

        const [tim] = await db.insert(schema.users).values({ email: 'tim@apple.com', name: 'Tim' }).returning();
        const [satya] = await db.insert(schema.users).values({ email: 'satya@ms.com', name: 'Satya' }).returning();

        await db.insert(schema.memberships).values([
            { userId: tim.id, orgId: apple.id, role: 'admin' },
            { userId: satya.id, orgId: msft.id, role: 'admin' }
        ]);

        const appleMemory = new MemoryService(db, { userId: tim.id, orgId: apple.id, role: 'admin' }, {
            getEmbedding: async () => [0.1, 0.2, 0.3, ...Array(1533).fill(0)]
        });

        const msftMemory = new MemoryService(db, { userId: satya.id, orgId: msft.id, role: 'admin' }, {
            getEmbedding: async () => [0.1, 0.2, 0.3, ...Array(1533).fill(0)]
        });

        console.log('Apple storing secret R&D data...');
        await appleMemory.store({
            content: 'Project Titan: The next generation vehicle interface.',
            type: 'document',
            visibility: 'org'
        });

        console.log('Microsoft storing strategy plans...');
        await msftMemory.store({
            content: 'Azure AI: expanding global footprint with new data centers.',
            type: 'document',
            visibility: 'org'
        });

        console.log('\nSatya (Microsoft) querying for "vehicle plans"...');
        const satyaResults = await msftMemory.query({ text: 'vehicle plans' });
        console.log(`Microsoft results count: ${satyaResults.length} (Expected: 0)`);

        console.log('\nTim (Apple) querying for "next gen vehicle"...');
        const timResults = await appleMemory.query({ text: 'next gen vehicle' });
        console.log(`Apple results count: ${timResults.length} (Expected: 1)`);
        if (timResults.length > 0) {
            console.log(`Found content: "${timResults[0].content}"`);
        }

        const logs = await db.select().from(schema.auditLogs).limit(5);
        console.log(`\nAudit Logs successfully recorded ${logs.length} operations.`);

    } catch (error) {
        console.error('Showcase failed:', error);
    } finally {
        await pool.end();
    }
}

runShowcase();
