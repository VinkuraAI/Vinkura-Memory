"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuditService = void 0;
const schema_1 = require("../db/schema");
class AuditService {
    constructor(db) {
        this.db = db;
    }
    /**
     * Logs a memory operation.
     * In a high-scale environment, this should delegate to a background queue (e.g., BullMQ, Inngest).
     */
    async log(payload) {
        try {
            // For now, persistent DB entries. 
            // Use .insert().values() to avoid transaction coupling if possible, 
            // but here we allow non-blocking usage in services.
            await this.db.insert(schema_1.auditLogs).values({
                orgId: payload.orgId,
                userId: payload.userId,
                action: payload.action,
                memoryItemId: payload.memoryItemId,
                metadata: payload.metadata ?? {},
            });
        }
        catch (error) {
            // In prod, this should go to a dedicated error logger/dead-letter queue
            console.error('[AuditService] Failed to record audit log', {
                error: error instanceof Error ? error.message : error,
                payload
            });
        }
    }
}
exports.AuditService = AuditService;
//# sourceMappingURL=audit.service.js.map