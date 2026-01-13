# Vinkura Memory Layer - Technical Specification

The Vinkura Memory Layer is a multi-tenant, production-safe memory engine for AI applications. It ensures data isolation, role-based access, and complete auditability for semantic knowledge.

## 1. Core Architecture

### Structural Isolation
The system enforces tenant isolation at the service constructor level. By requiring a `UserContext` on instantiation, all subsequent operations are implicitly scoped.

### Database Design
- **PostgreSQL + pgvector**: Leveraged for ACID compliance and efficient vector similarity search using HNSW indexes.
- **Strict Integrity**: Composite foreign keys ensure that a memory item's author must belong to the organization the item is stored in.

## 2. Security Model

### Access Control Layer
Located in `src/security/access-control.ts`, this layer centralizes permission checks.
- **verifyMembership**: Prevents users from storing data in organizations they don't belong to.
- **canAccessOrg**: Future-proof RBAC logic.

### Parameterized Vector Search
We avoid string interpolation for embeddings. Vectors are passed as parameters to SQL queries to prevent injection risks:
```typescript
const vectorParam = sql`${queryVector}`;
sql`1 - (${memoryItems.embedding} <=> ${vectorParam}::vector)`
```

## 3. Operations

### Storing Memory
1. Verifies membership via `AccessControl`.
2. Generates embedding.
3. Inserts `memory_item` and `audit_log` within a database transaction.

### Querying Memory (Semantic Search)
1. Generates query vector.
2. Filters by `orgId` (mandatory).
3. Filters by `visibility` (respects `private` notes owner + `org`/`public` availability).
4. Results are ordered by cosine distance with optional similarity thresholding.
5. Query is logged to the audit trail.

## 4. Auditing
Every significant action is recorded in `audit_logs`. This ensures that in enterprise environments, admins can trace exactly which user accessed which memory item and when.

## 5. Development Patterns
- **Pragmatic ORM**: Uses Drizzle for TypeScript-first developer experience without the performance overhead of traditional thick ORMs.
- **Dependency Injection**: `EmbeddingProvider` is an interface, allowing developers to switch between OpenAI, Gemini, or custom local models effortlessly.
