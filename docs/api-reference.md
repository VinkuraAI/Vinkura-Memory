# API Reference

## MemoryService

The primary interface for interaction with semantic memory.

### `constructor(db, context, provider)`
- `db`: `DbClient` (Drizzle instance)
- `context`: `UserContext` (userId, orgId, role)
- `provider`: `EmbeddingProvider`

### `store(options: StoreOptions): Promise<MemoryItem>`
Stores a new memory item.
- `options.content`: The text content.
- `options.type`: (Optional) `document`, `note`, `entity`, `event`, `system`.
- `options.visibility`: (Optional) `private`, `org`, `public`.
- `options.metadata`: (Optional) Arbitrary Record.

### `query(options: QueryOptions): Promise<QueryResult[]>`
Performs a semantic similarity search.
- `options.text`: The search query or question.
- `options.limit`: (Optional) Max results to return.
- `options.minSimilarity`: (Optional) Threshold for distance (0 to 1).

---

## AccessControl

Handles authorization and context validation.

### `validateContext(userId, orgId): Promise<UserContext>`
Verifies membership and returns a trusted context. Throws if invalid.

### `canAccessOrg(userId, orgId, requiredRole): Promise<boolean>`
Utility to check if a user has sufficient permissions for larger org actions.

---

## AuditService

Internal service used to record traceability data.

### `log(payload: AuditPayload): Promise<void>`
Records an action to the `audit_logs` table.

---

## EmbeddingProvider

Interface for plugging in different embedding models.

### `getEmbedding(text: string): Promise<number[]>`
Must return a vector of 1536 dimensions (configurable in schema).
