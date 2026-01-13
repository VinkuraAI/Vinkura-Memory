import { DbClient } from '../db';
export declare class AccessControl {
    private readonly db;
    constructor(db: DbClient);
    /**
     * Verifies that a user is a member of an organization.
     * Internal security check.
     */
    verifyMembership(userId: string, orgId: string): Promise<boolean>;
    /**
     * Validates if a user can perform a specific action within an org context.
     * This is where role-based logic (admin/member) is centralized.
     */
    canAccessOrg(userId: string, orgId: string, requiredRole?: 'admin' | 'member' | 'viewer'): Promise<boolean>;
    /**
     * Validates and returns a UserContext from the database.
     * This prevents spoofing of orgId/userId.
     */
    validateContext(userId: string, orgId: string): Promise<UserContext>;
}
export type UserContext = {
    userId: string;
    orgId: string;
    role: 'admin' | 'member' | 'viewer';
};
//# sourceMappingURL=access-control.d.ts.map