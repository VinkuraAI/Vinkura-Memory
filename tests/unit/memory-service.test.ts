import { describe, it, expect, vi } from 'vitest';
import { MemoryService } from '../../src/services/memory.service';
import { AccessControl } from '../../src/security/access-control';

describe('MemoryService Unit Tests (Mocked)', () => {
    const mockDb = {
        transaction: vi.fn(),
        select: vi.fn(),
        insert: vi.fn(),
        query: {
            memberships: {
                findFirst: vi.fn()
            }
        }
    } as any;

    const mockEmbedding = {
        getEmbedding: async () => [0.1, 0.2]
    };

    const context = {
        userId: 'user_1',
        orgId: 'org_1',
        role: 'admin' as const
    };

    it('should throw error if user is not a member of the organization on store', async () => {
        // Mock membership check to return false
        mockDb.query.memberships.findFirst.mockResolvedValueOnce(null);

        const service = new MemoryService(mockDb, context, mockEmbedding);

        await expect(service.store({ content: 'secret' }))
            .rejects.toThrow(/Unauthorized/);
    });

    it('should proceed to store if user is a member', async () => {
        // Mock membership check to return true
        mockDb.query.memberships.findFirst.mockResolvedValueOnce({ userId: 'user_1', orgId: 'org_1' });

        // Mock transaction and insert
        mockDb.transaction.mockImplementation(async (cb: any) => cb({
            insert: () => ({
                values: () => ({
                    returning: () => [{ id: 'item_1' }]
                })
            })
        }));

        const service = new MemoryService(mockDb, context, mockEmbedding);
        const result = await service.store({ content: 'hello' });

        expect(result.id).toBe('item_1');
        expect(mockDb.transaction).toHaveBeenCalled();
    });
});
