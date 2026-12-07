# Database Architecture & Guidelines — Court Booking API

## 1. Tech Stack & Execution Context
- **Database Engine:** PostgreSQL (running via Docker Compose)
- **ORM / Persistence:** Spring Data JPA / Hibernate (Java 25 + Spring Boot)
- **Migrations / Schema:** Prefer versioned SQL/Flyway/Liquibase migrations when available; keep `ddl-auto` safe (`validate` in prod/staging, avoid destructive auto-drops).

## 2. Naming & Formatting Conventions
- **Tables:** Plural, `snake_case` (`users`, `pitches`, `reservations`).
- **Columns:** `snake_case` (`client_name`, `start_time`, `price_per_hour`).
- **Primary Keys:** `id` (`BIGSERIAL` / `BIGINT` in SQL, `Long` in JPA).
- **Foreign Keys:** `<singular_entity>_id` (`pitch_id`, and optionally `created_by_user_id` if audit tracking is added).
- **Booleans:** Prefix with `is_` (`is_active`, `is_completed`).
- **Timestamps & Dates:** Use timezone-aware types (`TIMESTAMPTZ` / `OffsetDateTime` or `Instant`) for booking intervals, or clearly document timezone handling across the app. Include `created_at` and `updated_at` on core tables.

## 3. Core Entities & Domain Rules

### `users`
Internal staff accounts authenticated via Spring Security + JWT.
- `id`: PK
- `username`: unique, not null
- `password`: hashed password (BCrypt), not null
- `role`: enum (`ADMIN`, `WORKER`), not null
- `is_active`: boolean, default `true` (useful to deactivate staff without losing history)
- `created_at`, `updated_at`

### `pitches`
Courts/fields managed by `ADMIN`.
- `id`: PK
- `name`: not null (e.g., `"Cancha 1 - Césped Sintético"`)
- `description`: optional text (surface type, lighting, indoor/outdoor, notes)
- `price_per_hour`: decimal (`NUMERIC(12,2)`), not null, `> 0`
- `is_active`: boolean, not null, default `true` (allows maintenance/out-of-service states)
- `created_at`, `updated_at`

### `reservations`
Flexible time blocks booked by staff (`WORKER` / `ADMIN`) for clients via phone/WhatsApp.
- `id`: PK
- `pitch_id`: FK -> `pitches.id`, not null
- `client_name`: not null
- `client_phone`: not null
- `start_time`: not null
- `end_time`: not null, must satisfy `end_time > start_time`
- `total_price`: decimal (`NUMERIC(12,2)`), not null, `>= 0` (persisted snapshot at booking time so future rate changes don't alter past reservations)
- `payment_status`: enum (`PENDING`, `DEPOSIT_PAID`, `PAID`), not null, default `PENDING`
- `is_completed`: boolean, not null, default `false` (used by live dashboard to mark finished/checked-off slots)
- `created_at`, `updated_at`

## 4. Critical Business & Integrity Constraints
1. **No Overlapping Bookings:** Two active reservations on the same `pitch_id` cannot overlap in time (`new_start < existing_end AND new_end > existing_start`). Enforce validation in the service layer AND consider PostgreSQL `EXCLUDE USING gist` (with `btree_gist`) for concurrency safety.
2. **Flexible Durations:** Support arbitrary minute intervals (e.g., 45 min, 60 min, 90 min) without assuming fixed hourly slots.
3. **Referential Integrity:** Decide explicit `ON DELETE` behavior on foreign keys (e.g., prevent deleting a pitch that already has reservations, or soft-deactivate via `is_active = false`).
4. **Indexes:** Add indexes on `reservations(pitch_id, start_time, end_time)` and `reservations(start_time, end_time, is_completed)` to keep overlap checks and live dashboard queries fast.

## 5. Agent Rules (Guardrails)
- **Propose first:** When asked for schema changes, show the proposed entities, columns, constraints, and indexes before applying edits.
- **Never break existing migrations:** Create a new migration/change set instead of editing already-applied ones.
- **Ask before destructive changes:** Always ask for confirmation before dropping tables/columns, narrowing types, or adding strict constraints that might fail on existing rows.
- **Avoid over-engineering:** Keep tables focused on current requirements unless an extension is explicitly requested.