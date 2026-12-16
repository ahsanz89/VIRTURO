# VIRTURO

**Explore. Customize. Experience.** — the AI-powered world of vehicle imagination.

VIRTURO is a web platform for discovering vehicles, transforming them with AI (body structure, proportions, paint, interior, wheels) and creating entirely original vehicle concepts from a description. Interactive 3D appears wherever a licensed model exists; AI image generation never depends on 3D.

| | |
|---|---|
| Frontend + API | Next.js 16 (App Router, React 19, TypeScript, Tailwind CSS 4) on **Vercel** |
| Database, auth, file storage | **Supabase** (Postgres with row-level security, Auth, private Storage buckets) |
| AI image generation | **fal.ai** queue API behind a provider adapter (default model: Google Nano Banana 2) |
| 3D | three.js via React Three Fiber + Drei, glTF/GLB |
| Mobile-ready API | Versioned REST at `/api/v1`, accepts `Authorization: Bearer <Supabase access token>` |

## Quick start

```bash
pnpm install
cp .env.example .env.local   # fill in values (see below)
pnpm dev                     # http://localhost:3000
```

Without Supabase variables the site runs on the built-in **sample catalog** (read-only). Without `FAL_KEY` the Studio runs in **demo mode**: results are labelled illustrations, never presented as AI output.

### Commands

| Command | What it does |
|---|---|
| `pnpm dev` | Local development |
| `pnpm build` / `pnpm start` | Production build / serve |
| `pnpm lint` · `pnpm typecheck` · `pnpm test` | ESLint · TypeScript · Vitest unit tests |
| `pnpm db:seed-sql` | Regenerate `supabase/seed.sql` from `src/data/catalog-seed.ts` |

## Environment variables

| Name | Where | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | public | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | public | Supabase publishable key (safe in the browser; RLS protects data) |
| `NEXT_PUBLIC_SITE_URL` | public | Canonical site URL (used for auth redirects and demo renders) |
| `FAL_KEY` | **server only** | fal.ai API key. Unset = demo mode |
| `FAL_MODEL_GENERATE` | server | fal endpoint for text-to-image (default `fal-ai/nano-banana-2`) |
| `FAL_MODEL_EDIT` | server | fal endpoint for image editing (default `fal-ai/nano-banana-2/edit`) |
| `GENERATIONS_PER_MINUTE` | server | Per-user rate limit (default 6) |

Never commit secrets. On Vercel set them under **Project → Settings → Environment Variables**.

## Database

Migrations live in `supabase/migrations`. Apply them with the Supabase CLI (`supabase db push`) or the SQL editor, then run `supabase/seed.sql` for the sample catalog.

Key rules enforced in the database:
- Catalog tables (`manufacturers`, `vehicles`, `vehicle_assets`) are readable by everyone and writable only by admins.
- Designs are owner-only unless the owner shares them (`link` or `public`). Reference images are always private.
- Credits are an append-only ledger; `charge_generation` / `refund_generation` are atomic security-definer functions.
- Emails in `admin_emails` become admins on sign-up.

## Architecture

```
Browser ──► Next.js on Vercel (pages + /api/v1 route handlers)
              │  Supabase JS (user's JWT → RLS)
              ├──► Supabase Postgres / Auth / Storage
              └──► AI provider adapter ──► fal.ai queue (submit → status → result)
```

Generation flow: the client posts to `/api/v1/projects/:id/generations`; the server interprets the prompt into a structured **TransformationPlan**, compiles a provider prompt, charges credits, and submits to the fal queue (no long-running function). The client polls `/api/v1/versions/:id`; when the job completes, the server copies the images into the user's private Storage folder and records the version. Failed or timed-out jobs are refunded automatically.

See `docs/DECISIONS.md` for the reasoning, services, costs and roadmap.

## Project structure

```
src/
  app/(site)/        public site, explore, vehicle pages, garage, admin
  app/(workspace)/   immersive AI Studio
  app/api/v1/        REST API (web + future mobile apps)
  components/        ui · layout · vehicle · studio · garage · admin
  lib/ai/            plan interpreter, prompt compiler, moderation, providers (fal, demo)
  lib/assets/        licensed-asset importers (Wikimedia Commons)
  lib/i18n/          locales (en complete; ur/ar previews), RTL support
  data/              sample catalog (clearly labelled)
supabase/            migrations + seed
tests/               unit tests
```

## Legal

AI outputs are creative visual concepts, not engineering designs, and imply no manufacturer endorsement. Vehicle names identify vehicles only. Every imported image stores its source, author and licence.
