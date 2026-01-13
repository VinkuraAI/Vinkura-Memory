import { eq, and } from 'drizzle-orm';
import { DbClient } from '../db';
import { memberships } from '../db/schema';

export class AccessControl {
    constructor(private readonly db: DbClient) { }

    /**
     * Verifies that a user is a member of an organization.
     * Internal security check.
     */
    async verifyMembership(userId: string, orgId: string): Promise<boolean> {
        const membership = await this.db.query.memberships.findFirst({
            where: and(
                eq(memberships.userId, userId),
                eq(memberships.orgId, orgId)
            )
        });
        return !!membership;
    }

    /**
     * Validates if a user can perform a specific action within an org context.
     * This is where role-based logic (admin/member) is centralized.
     */
    async canAccessOrg(userId: string, orgId: string, requiredRole: 'admin' | 'member' | 'viewer' = 'viewer'): Promise<boolean> {
        const membership = await this.db.query.memberships.findFirst({
            where: and(
                eq(memberships.userId, userId),
                eq(memberships.orgId, orgId)
            )
        });

        if (!membership) return false;

        // Direct role comparison for now (admin > member > viewer)
        const roles = { admin: 3, member: 2, viewer: 1 };
        return roles[membership.role as keyof typeof roles] >= roles[requiredRole];
    }

    /**
     * Validates and returns a UserContext from the database.
     * This prevents spoofing of orgId/userId.
     */
    async validateContext(userId: string, orgId: string): Promise<UserContext> {
        const membership = await this.db.query.memberships.findFirst({
            where: and(
                eq(memberships.userId, userId),
                eq(memberships.orgId, orgId)
            )
        });

        if (!membership) {
            throw new Error(`Invalid Context: User ${userId} has no membership in organization ${orgId}`);
        }

        return {
            userId,
            orgId,
            role: membership.role as 'admin' | 'member' | 'viewer'
        };
    }
}

export type UserContext = {
    userId: string;
    orgId: string;
    role: 'admin' | 'member' | 'viewer';
};
