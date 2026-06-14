## Issue 1: Infrastructure Foundations and Public Table of Contents Listing

### What to build

Build the core data infrastructure and the public hierarchical routing path for a book's Table of Contents. This vertical slice sets up the database connection pooling, defines the baseline tables for books and chapters, and provides a lightweight API endpoint to list structural metadata without loading heavy text components.

The schema alignment requires a compound unique constraint to block duplicate position configurations per book, as established in the prototype:
```
@@unique([bookId, sortOrder])
```
### Acceptance criteria

-   [ ] Database infrastructure is deployed with decoupled tables for `books` and `chapters` utilizing UUIDv4 primary keys.
    
-   [ ] A public HTTP `GET /books/:book_id/chapters` route reads from the database and returns a lightweight array of chapter metadata objects containing only `id`, `title`, and `sortOrder`.
    
-   [ ] The returned array is sorted deterministically in ascending order according to an explicit integer `sortOrder` database column.
    
-   [ ] Cross-Origin Resource Sharing (CORS) is configured via a strict allowed domain whitelist derived from environment variables rather than a wildcard catch-all (`*`).
    
-   [ ] Missing or invalid UUID parameters in the URL route generate standard, uniform HTTP failure payloads with appropriate semantic status codes via a native validation framework layer.
    

### Blocked by

-   None - can start immediately
    

## Issue 2: Context-Aware Chapter Content Reading

### What to build

Implement the detailed reading path for a single chapter. This vertical slice exposes a flat endpoint that fetches full chapter text contents alongside a computed, API-driven adjacent pagination context. The navigation payload includes complete JSON structural references containing the target ID and title for flanking nodes, ensuring the client app frontend remains decoupled from sequential counting logic or ID tracking.

The JSON payload structure for the navigation boundary context must match the decided shape:
```
"pagination": { "prev_chapter": { "id": "uuid-string", "title": "Chapter 1: The Departure" }, "next_chapter": { "id": "uuid-string", "title": "Chapter 3: The Dark Woods" } }
```

### Acceptance criteria

-   [ ] A public HTTP `GET /chapters/:id` flat route accurately fetches a specific chapter's single record including its long-form `content` column text.
    
-   [ ] The API performs lookups to identify adjacent preceding and succeeding chapters belonging to the same book based on the current chapter's `sortOrder` boundary limits.
    
-   [ ] The response payload successfully injects a `pagination` metadata block mapping out the explicit `{ id, title }` objects for both `prev_chapter` and `next_chapter`.
    
-   [ ] When a reader lands on boundaries (the first or final chapter of a book), the corresponding object keys explicitly return `null` so the frontend can adjust navigation tools.
    
-   [ ] Querying a non-existent chapter ID triggers an automated, uniform RFC-compliant HTTP `404 Not Found` error response.
    

### Blocked by

-   Issue 1: Infrastructure Foundations and Public Table of Contents Listing
    

## Issue 3: Protected Administrative Mutations with Statically Stored Metadata Metrics

### What to build

Establish administrative state mutation capabilities and guard rails for managing the archive library. This final end-to-end slice introduces middleware to protect write operations using a static bearer token strategy and enforces compile-time request schema validations. Additionally, it respects the static storage design for book overview metrics where calculated properties like reading time are updated out-of-band and stored as simple integers to guarantee high-performance dashboard listing lookups.

### Acceptance criteria

-   [ ] Administrative mutative routes (`POST`, `PUT`, `DELETE`) are exposed for books and chapters, integrated with runtime type schemas for continuous type synchronization.
    
-   [ ] A global authentication middleware hook intercepts all incoming write paths, cross-checking the `Authorization` header against a secure `ADMIN_API_KEY` environment token.
    
-   [ ] Requests missing a valid bearer token are rejected immediately with a uniform HTTP `401 Unauthorized` response before touching any query handlers.
    
-   [ ] The `Books` schema contains a plain integer field `readingTime` representing pre-calculated values in minutes to enable rapid listing queries without dynamic text parsing.
    
-   [ ] Administrative creation or modification of chapter contents executes successfully, enabling downstream calculations or mock service hooks to persist updated integers to the database record.
    

### Blocked by

-   Issue 2: Context-Aware Chapter Content Reading