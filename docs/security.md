# Security Design and Multi-Tenancy

Vinkura Memory Layer is built with security as a primary citizen. Multi-tenancy is not an afterthought but a foundational architectural constraint.

## Multi-Tenant Isolation

### Service-Level Scoping
The `MemoryService` is designed to be instantiated with a `UserContext`. This context is immutable once the service is created. 

```typescript
const service = new MemoryService(db, validatedContext, provider);
```

Every query executed by this service instance automatically injects the `org_id` into the SQL `WHERE` clause:

```sql
SELECT ... FROM memory_items WHERE org_id = $1 AND ...
```

### Database-Level Safeguards
We use composite foreign keys to ensure that data integrity matches the business logic.

- **Constraint**: `fk_author_membership`
- **Definition**: `FOREIGN KEY (user_id, org_id) REFERENCES memberships(user_id, org_id)`

This constraint ensures that a user can never be associated with a memory item belonging to an organization they are not a member of, even if the application logic were to attempt such an operation.

## Role-Based Access Control (RBAC)

Memory items support three visibility levels:
1. **Private**: Only the creator (user_id match) within the organization can see it.
2. **Org**: Everyone within the organization can see it.
3. **Public**: Available to all tenants (internal system knowledge).

The `AccessControl` layer handles these checks dynamically during the semantic search phase.

## Access Logs & Auditability

Every interaction is captured by the `AuditService`.
- **Identity**: Who (userId) and Where (orgId).
- **Action**: Store, Query, Update, Delete.
- **Traceability**: Links to the specific `memory_item_id` where applicable.
- **Context**: Captures metadata about the query (e.g., query text length, result count).

## Preventing Context Spoofing

The `AccessControl.validateContext(userId, orgId)` method should be used at the edge of your application (e.g., in a middleware or a GraphQL resolver). It verifies that the `userId` actually belongs to the `orgId` in the database, returning a trusted `UserContext` that can safely be passed to the `MemoryService`.
