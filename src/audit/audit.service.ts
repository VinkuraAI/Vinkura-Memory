import { DbClient } from '../db';
import { auditLogs } from '../db/schema';

export interface AuditPayload {
    orgId: string;
    userId: string;
    action: string;
    memoryItemId?: string;
    metadata?: Record<string, any>;
}

export class AuditService {
    constructor(private readonly db: DbClient) { }

    /**
     * Logs a memory operation.
     * In a high-scale environment, this should delegate to a background queue (e.g., BullMQ, Inngest).
     */
    async log(payload: AuditPayload): Promise<void> {
        try {
            // For now, persistent DB entries. 
            // Use .insert().values() to avoid transaction coupling if possible, 
            // but here we allow non-blocking usage in services.
            await this.db.insert(auditLogs).values({
                orgId: payload.orgId,
                userId: payload.userId,
                action: payload.action,
                memoryItemId: payload.memoryItemId,
                metadata: payload.metadata ?? {},
            });
        } catch (error) {
            // In prod, this should go to a dedicated error logger/dead-letter queue
            console.error('[AuditService] Failed to record audit log', {
                error: error instanceof Error ? error.message : error,
                payload
            });
        }
    }
}
