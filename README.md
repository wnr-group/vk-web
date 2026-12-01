# VK web

Website and operations platform for Laxmi Wood Carvings (VK): public catalogue, custom orders, wholesale quotes, order tracking, employee and admin panels.

Same stack and folder layout as `lesparo-web`: Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS 4, Prisma 7 on Supabase Postgres, Supabase Storage, Zod, Vitest.

## Run locally (Docker)

Everything runs in Docker. Production is Vercel + Supabase; locally we run Supabase's own stack so the database and storage behave the same.

```bash
npm install
npm run supabase:start
npx supabase@3.4.0 status -o env
cp .env.example .env.local
docker compose up -d --build
docker compose run --rm app npm run db:deploy
docker compose run --rm app npm run db:seed
```

Fill `SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY` in `.env.local` from the `status` output (local demo keys).

| What                              | URL                                                                       |
| --------------------------------- | ------------------------------------------------------------------------- |
| App (dev, hot reload)             | http://localhost:3000                                                     |
| App (production image)            | http://localhost:3001 — `docker compose --profile prod up -d --build web` |
| Supabase Studio (tables, storage) | http://127.0.0.1:54323                                                    |
| Mailpit (emails)                  | http://localhost:8025                                                     |
| Style guide                       | http://localhost:3000/style-guide                                         |

Stop: `docker compose down` and `npm run supabase:stop`.

## Images

Files live in Supabase Storage (bucket `product-images`). The database stores only the storage key (e.g. `products/<slug>/1.jpg`). Pages build the link with `mediaUrl(key)` (`lib/media.ts`), served by `app/media/[...path]/route.ts` with long-lived caching. Set `NEXT_PUBLIC_MEDIA_BASE_URL` to serve from a CDN instead.

## Layout

```
app/(site)/                 public pages (shared header and footer)
app/admin/(panel)/          admin pages (shared sidebar)
app/media/[...path]/        stored images
app/api/<name>/route.ts     HTTP APIs
components/site/            public UI
components/admin/           admin UI (admin-nav.ts = sidebar links, ui.tsx = page helpers)
components/ui/              shared buttons and primitives
lib/services/               data access and business logic (cached reads)
lib/validation/             Zod schemas
lib/storage.ts              Supabase Storage (server only)
lib/db.ts                   Prisma client
prisma/                     schema.prisma and migrations
scripts/                    seed and CLI scripts
supabase/                   local Supabase config
tests/unit/                 Vitest tests
```

## Adding something new

| To add             | Create                                                                                                                         |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| A public page      | `app/(site)/<name>/page.tsx`                                                                                                   |
| An admin page      | `app/admin/(panel)/<name>/page.tsx` and a link in `components/admin/admin-nav.ts`                                              |
| An API             | `app/api/<name>/route.ts`                                                                                                      |
| A form handler     | `actions.ts` with `"use server"` next to the page                                                                              |
| Logic / data reads | `lib/services/<name>.ts` (`"use cache"` + `cacheTag`)                                                                          |
| A table            | a `model` in `prisma/schema.prisma`, then `docker compose run --rm app npm run db:migrate`; enable RLS for it in the migration |
| A test             | `tests/unit/<name>.test.ts`                                                                                                    |

## Scripts

| Command                                      | What it does                                                                |
| -------------------------------------------- | --------------------------------------------------------------------------- |
| `npm run dev` / `build` / `start`            | Dev server / production build / production server                           |
| `npm run lint` / `type-check` / `test`       | ESLint / TypeScript / unit tests                                            |
| `npm run db:migrate` / `db:deploy`           | Create + apply migrations / apply migrations                                |
| `npm run db:seed`                            | Load starting catalogue, banners, FAQs and settings (refuses in production) |
| `npm run supabase:start` / `stop` / `status` | Local Supabase stack in Docker                                              |
