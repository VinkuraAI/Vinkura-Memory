-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Organizations Table
CREATE TABLE IF NOT EXISTS organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Users Table
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT UNIQUE NOT NULL,
    name TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Memberships (Linking Users to Organizations with Roles)
CREATE TYPE user_role AS ENUM ('admin', 'member', 'viewer');

CREATE TABLE IF NOT EXISTS memberships (
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    org_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    role user_role NOT NULL DEFAULT 'member',
    PRIMARY KEY (user_id, org_id)
);

-- Memory Items Table (The Vector Store)
CREATE TYPE memory_visibility AS ENUM ('private', 'org', 'public');
CREATE TYPE memory_type AS ENUM ('document', 'note', 'entity', 'event', 'system');

CREATE TABLE IF NOT EXISTS memory_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    visibility memory_visibility NOT NULL DEFAULT 'private',
    type memory_type NOT NULL DEFAULT 'note',
    content TEXT NOT NULL,
    embedding vector(1536),
    metadata JSONB DEFAULT '{}' NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    -- Ensure author is a member of the organization
    CONSTRAINT fk_author_membership FOREIGN KEY (user_id, org_id) 
        REFERENCES memberships(user_id, org_id) ON DELETE SET NULL
);

-- Create HNSW index for faster similarity search
-- Note: Replace 1536 with your actual embedding dimension
CREATE INDEX IF NOT EXISTS memory_items_embedding_idx ON memory_items 
USING hnsw (embedding vector_cosine_ops);

-- Audit Logs Table
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id UUID NOT NULL REFERENCES organizations(id),
    user_id UUID NOT NULL REFERENCES users(id),
    action TEXT NOT NULL, -- e.g., 'store', 'query', 'delete', 'update'
    memory_item_id UUID REFERENCES memory_items(id) ON DELETE SET NULL,
    metadata JSONB DEFAULT '{}',
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
