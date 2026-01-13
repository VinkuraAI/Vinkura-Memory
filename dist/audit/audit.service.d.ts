import { DbClient } from '../db';
export interface AuditPayload {
    orgId: string;
    userId: string;
    action: string;
    memoryItemId?: string;
    metadata?: Record<string, any>;
}
export declare class AuditService {
    private readonly db;
    constructor(db: DbClient);
    /**
     * Logs a memory operation.
     * In a high-scale environment, this should delegate to a background queue (e.g., BullMQ, Inngest).
     */
    log(payload: AuditPayload): Promise<void>;
}
//# sourceMappingURL=audit.service.d.ts.map