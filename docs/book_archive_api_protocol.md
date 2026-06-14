# Plan Dissection Interview Protocol: Book Archive API

This document covers the complete architectural breakdown, design tree branches, and technical decisions established during the system design session for the **Book Archive API** backend.

---

## 🏛️ Final Shared Blueprint Overview

1. **Tech Stack:** Fastify + Prisma ORM + Neon Postgres (using traditional persistent connection pooling).
2. **Database Schema:**
   * **Books:** `id` (UUIDv4), `title`, `author`, `summary`, `reading_time` (statically stored integer updated via worker/service), `book_cover_url`.
   * **Chapters:** `id` (UUIDv4), `book_id` (Foreign Key), `title`, `content` (merged text layer), `sort_order` (explicit positional integer).
3. **API Routing Patterns:**
   * `GET /books/:book_id/chapters` -> Lightweight Table of Contents array yielding `{ id, title }` metadata without heavy text layers.
   * `GET /chapters/:id` -> Detailed reading payload providing full content text alongside pagination contexts.
4. **Navigation Mechanics:** `GET /chapters/:id` includes an API-driven pagination map supplying the explicit structure `{"id": "UUID", "title": "abc"}` for adjacent chapters, removing sequential lookup tracking from the client app frontend.
5. **Security & Guardrails:** Robust endpoint schema runtime validation via Typebox/Zod, explicit cross-origin origin-matching filters via `@fastify/cors`, uniform error payloads via `@fastify/sensible`, and a strict static token validation layer (`ADMIN_API_KEY`) defending administrative mutative write operations.

---

## 🪵 Detailed Design Tree Resolution

### Step 1: The Core Database Schema & Relationships
* **Initial Proposal:** Three tables: `Books`, `Chapters`, and `Contents` (maintaining a 1:1 foreign-key link between chapters and contents).
* **The Dilemma:** Separating `Chapters` and `Contents` forces an expensive database read join on every transaction query without a strong functional reason, introducing needless storage overhead and access latency.
* **Decision:** Collapse the resource structure. Eliminate the `Contents` table entirely and merge the long text `content` column directly into the `Chapters` table. This leaves two clean resources and simplifies database indexing.

### Step 2: Resource Routing and Fetching Patterns
* **Decision:** Hybrid/Flat routing pattern for structural decoupling. 
  * The Table of Contents is listed under a hierarchical pattern: `GET /books/:book_id/chapters`. It selectively fetches only structural metadata to guarantee minimal network transfer footprints.
  * Single chapter reading actions are handled via independent flat routes: `GET /chapters/:id`. This prevents deep nesting patterns and decreases path parsing logic overhead.

### Step 3: Pagination and Navigation Strategy
* **Decision:** Native API-Driven Pagination Context. Relying on client-side sequential math calculations breaks down if IDs are non-sequential or random strings. 
* **Payload Shape:** The chapter retrieval endpoint injects complete JSON structural references containing the target ID and title for adjacent nodes:
  ```json
  "pagination": {
    "prev_chapter": { "id": "uuid-string", "title": "Chapter 1: The Departure" },
    "next_chapter": { "id": "uuid-string", "title": "Chapter 3: The Dark Woods" }
  }
  ```
  If the reader reaches boundaries (the opening or closing node of a book), the corresponding object explicitly returns `null`. This allows the frontend to immediately build tooltips and safely adjust navigational components.

### Step 4: Sorting and Ordering Logic
* **Decision:** Explicit sorting constraints over implicit generation rules. Relying on chronological insertion tracking keys (`id`, `created_at`) introduces severe edge cases if elements are uploaded out of sequence. An explicit `sort_order` or `chapter_number` column is added to the `Chapters` schema to enforce total ordering control.

### Step 5: Book Metadata & Front-Page Presentation
* **Decision:** Statically Stored metrics driven by an decoupled external calculation layer. Aggregating long text column lengths across massive indices dynamically on every index search call severely kills performance. Instead, the pre-calculated time value is persisted to a plain integer field `reading_time` directly within the `Books` record table, enabling sub-millisecond lookups on listing queries.

### Step 6: Authentication, Roles, and Write Access
* **Decision:** Static Bearer Token Authentication Middleware. For a compact personal or small-scale book system, deploying exhaustive RBAC frameworks, verification flows, or dedicated credential setups introduces major over-engineering complexity. Administrative operations (`POST`, `PUT`, `DELETE`) are universally guarded by cross-checking incoming values against a secure environment string variable key (`ADMIN_API_KEY`) passed inside the standard `Authorization` header.

### Step 7: Technical Stack, Driver Layer & Database Engines
* **Decision:** Fastify server framework + Prisma ORM + Neon Serverless Postgres. Fastify provides a high-throughput runtime with minimal footprint overhead. Since the stack will deploy to a persistent host platform container, standard connection pooling is utilized via Prisma's native client connection engine to manage resource boundaries effectively.

### Step 8: Input Validation, Error Interception & Type Safety
* **Decision:** Schema validation using an integrated compile-time type provider (Typebox or Zod) to maintain continuous type synchronization directly alongside Prisma auto-generated models. Error standardization relies on Native Fastify Processing maps using `@fastify/sensible` to format explicit RFC-compliant HTTP failure states with accurate status codes automatically.

### Step 9: Cross-Origin Resource Sharing (CORS) Security
* **Decision:** Domain Whitelisting via `@fastify/cors`. Because client frontends and API servers typically exist across independent domains, using general catch-all wildcards (`*`) creates structural flaws. Allowed origins are constrained explicitly via environment arrays to lock access strictly down to trusted domains.

### Step 10: Primary Key Identification Strategy
* **Decision:** Universally Unique Identifiers (UUIDv4) for primary identifiers. Traditional auto-increment counters expose internal indexing details, allowing data scrapers to extract the entire text library via trivial sequential counting loops. String-based UUID formats secure the data perimeter effectively.

---

## 🛠️ Complete Structural Blueprint Code

### 1. Prisma Data Layer Structure (`prisma/schema.prisma`)

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

model Book {
  id           String    @id @default(uuid()) @db.Uuid
  title        String
  author       String
  summary      String    @db.Text
  readingTime  Int       @default(0) // Pre-calculated in minutes by service layer
  bookCoverUrl String?
  chapters     Chapter[]
  createdAt    DateTime  @default(now())
  updatedAt    DateTime  @updatedAt

  @@map("books")
}

model Chapter {
  id        String   @id @default(uuid()) @db.Uuid
  bookId    String   @db.Uuid
  title     String
  content   String   @db.Text
  sortOrder Int      // Explicit positioning tracker
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  book Book @relation(fields: [bookId], references: [id], onDelete: Cascade)

  @@unique([bookId, sortOrder]) // Blocks duplicate position configurations per book
  @@map("chapters")
}
```

### 2. Fastify Routing Implementation Layer (`src/routes.ts`)

```typescript
import { FastifyInstance, FastifyPluginOptions, FastifyReply, FastifyRequest } from 'fastify';
import { PrismaClient } from '@prisma/client';
import { Type, Static } from '@sinclair/typebox';

const prisma = new PrismaClient();

// Validation Schema Layouts
const ParamsWithId = Type.Object({ id: Type.String({ format: 'uuid' }) });
const ParamsWithBookId = Type.Object({ book_id: Type.String({ format: 'uuid' }) });

export default async function bookRoutes(fastify: FastifyInstance, options: FastifyPluginOptions) {
  
  // --- Administrative Middleware Route Hook ---
  fastify.addHook('preHandler', async (request: FastifyRequest, reply: FastifyReply) => {
    const isWriteOperation = ['POST', 'PUT', 'DELETE'].includes(request.method);
    if (isWriteOperation) {
      const authHeader = request.headers.authorization;
      const adminToken = process.env.ADMIN_API_KEY;

      if (!authHeader || authHeader !== `Bearer ${adminToken}`) {
        return reply.unauthorized('Invalid or missing administrative token');
      }
    }
  });

  // --- Public Operational Reading Paths ---

  // 1. Table of Contents Listing (Light structural lookup)
  fastify.get('/books/:book_id/chapters', {
    schema: { params: ParamsWithBookId }
  }, async (request, reply) => {
    const { book_id } = request.params as Static<typeof ParamsWithBookId>;

    const chapters = await prisma.chapter.findMany({
      where: { bookId: book_id },
      select: { id: true, title: true, sortOrder: true },
      orderBy: { sortOrder: 'asc' }
    });

    return chapters;
  });

  // 2. Focused Chapter Content Reading (With adjacent pagination contexts)
  fastify.get('/chapters/:id', {
    schema: { params: ParamsWithId }
  }, async (request, reply) => {
    const { id } = request.params as Static<typeof ParamsWithId>;

    const currentChapter = await prisma.chapter.findUnique({
      where: { id }
    });

    if (!currentChapter) {
      return reply.notFound('The requested chapter could not be located.');
    }

    // Parallel calculations of flanking structural entities based on sort_order bounds
    const [prevChapter, nextChapter] = await Promise.all([
      prisma.chapter.findFirst({
        where: { 
          bookId: currentChapter.bookId, 
          sortOrder: { lt: currentChapter.sortOrder } 
        },
        select: { id: true, title: true },
        orderBy: { sortOrder: 'desc' }
      }),
      prisma.chapter.findFirst({
        where: { 
          bookId: currentChapter.bookId, 
          sortOrder: { gt: currentChapter.sortOrder } 
        },
        select: { id: true, title: true },
        orderBy: { sortOrder: 'asc' }
      })
    ]);

    return {
      id: currentChapter.id,
      book_id: currentChapter.bookId,
      title: currentChapter.title,
      content: currentChapter.content,
      pagination: {
        prev_chapter: prevChapter || null,
        next_chapter: nextChapter || null
      }
    };
  });
}
```

---

## 🚀 Bootstrap & Execution Instructions

Follow these execution steps to deploy your local instance cleanly:

1. **Initialize Project & Dependencies:**
   ```bash
   npm init -y
   npm i fastify @prisma/client @fastify/cors @fastify/sensible @sinclair/typebox
   npm i -D prisma typescript @types/node
   ```
2. **Setup Local Environment Variable Maps (`.env`):**
   ```env
   DATABASE_URL="postgresql://<user>:<password>@<host>/<db>?sslmode=require"
   ADMIN_API_KEY="generate_your_secure_random_string_token_here"
   ```
3. **Synchronize System Entities to Cloud Postgres Instance:**
   ```bash
   npx prisma db push
   ```