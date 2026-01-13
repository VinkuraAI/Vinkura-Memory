"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AccessControl = void 0;
const drizzle_orm_1 = require("drizzle-orm");
const schema_1 = require("../db/schema");
class AccessControl {
    constructor(db) {
        this.db = db;
    }
    /**
     * Verifies that a user is a member of an organization.
     * Internal security check.
     */
    async verifyMembership(userId, orgId) {
        const membership = await this.db.query.memberships.findFirst({
            where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(schema_1.memberships.userId, userId), (0, drizzle_orm_1.eq)(schema_1.memberships.orgId, orgId))
        });
        return !!membership;
    }
    /**
     * Validates if a user can perform a specific action within an org context.
     * This is where role-based logic (admin/member) is centralized.
     */
    async canAccessOrg(userId, orgId, requiredRole = 'viewer') {
        const membership = await this.db.query.memberships.findFirst({
            where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(schema_1.memberships.userId, userId), (0, drizzle_orm_1.eq)(schema_1.memberships.orgId, orgId))
        });
        if (!membership)
            return false;
        // Direct role comparison for now (admin > member > viewer)
        const roles = { admin: 3, member: 2, viewer: 1 };
        return roles[membership.role] >= roles[requiredRole];
    }
    /**
     * Validates and returns a UserContext from the database.
     * This prevents spoofing of orgId/userId.
     */
    async validateContext(userId, orgId) {
        const membership = await this.db.query.memberships.findFirst({
            where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(schema_1.memberships.userId, userId), (0, drizzle_orm_1.eq)(schema_1.memberships.orgId, orgId))
        });
        if (!membership) {
            throw new Error(`Invalid Context: User ${userId} has no membership in organization ${orgId}`);
        }
        return {
            userId,
            orgId,
            role: membership.role
        };
    }
}
exports.AccessControl = AccessControl;
//# sourceMappingURL=access-control.js.map