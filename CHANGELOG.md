# Changelog

All notable changes to this project will be documented in this file.

## [0.2.0] - 2026-01-13

### Added
- **Namespace Support**: Organize memory within an organization using namespaces (e.g., 'production', 'staging', 'project-x').
- **Brand Identity**: Introduced the official Vinkura Memory logo and streamlined README branding.
- **Enhanced Traceability**: Audit logs now capture namespace context for deeper observability.
- **Refined Security Verification**: Transitioned to mandatory context validation in production-recommended flows.

### Fixed
- Resolved duplicate export ambiguity in `src/index.ts`.
- Fixed `ECONNREFUSED` issues during build by implementing resilient test skipping and mocked unit tests.

## [0.1.0] - 2026-01-13
- Initial release of Vinkura Memory Layer.
- Multi-tenancy isolation at Service and DB levels.
- Support for PostgreSQL and pgvector.
- Audit logging for all operations.
