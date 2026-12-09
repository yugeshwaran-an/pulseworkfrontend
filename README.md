# Fullstack Backend

## Supabase setup

1. Create a Supabase project.
2. Run [`supabase/migrations/20261209000000_initial_schema.sql`](./supabase/migrations/20261209000000_initial_schema.sql)
   in the Supabase SQL Editor.
3. Copy `.env.example` to `.env` and set `SUPABASE_URL`,
   `SUPABASE_SERVICE_ROLE_KEY`, and a `JWT_SECRET` with at least 32 characters.
   Set `FRONTEND_URL` to the frontend origin (for example,
   `http://localhost:5173` for local Vite development).
   The service-role key is server-only; never expose it in frontend code.
4. Install dependencies with `npm install`, then start with `npm run dev`.

The API keeps its existing JWT and bcrypt-based authentication. User passwords
are stored as bcrypt hashes in `app_users`; Supabase Auth is not used. The
Supabase service-role key is used only by this backend, while row-level security
is enabled on both tables.

The schema migration creates empty tables; it does not transfer existing data
from MongoDB.
