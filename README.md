# VIRTURO

**Explore. Customize. Experience.** — the AI-powered world of vehicle imagination.

VIRTURO is a web platform for discovering vehicles, transforming them with AI (body structure, proportions, paint, interior, wheels) and creating entirely original vehicle concepts from a description. Real vehicle photos come from Wikimedia Commons and 360° views from free community models on Sketchfab; AI image generation never depends on 3D.

**Running cost: $0.** Every service is open source or on a permanent free plan with no card attached — see `docs/DECISIONS.md` for limits.

| | |
|---|---|
| Frontend + API | Next.js 16 (App Router, React 19, TypeScript, Tailwind CSS 4) on **Vercel** |
| Database, auth, file storage | **Supabase** (Postgres with row-level security, Auth, private Storage buckets) |
| AI image generation | **FLUX.2 [klein] 4B** (Apache-2.0) on **Cloudflare Workers AI** free plan; **Pollinations** as a no-key fallback — behind one provider interface |
| Real-vehicle media | Wikimedia Commons photos (CC0/PD/CC BY/BY-SA), Sketchfab community 3D embeds (display only) |
| 3D | three.js via React Three Fiber + Drei, glTF/GLB |
| Mobile-ready API | Versioned REST at `/api/v1`, accepts `Authorization: Bearer <Supabase access token>` |

## Quick start

```bash
pnpm install
cp .env.example .env.local   # fill in values (see below)
pnpm dev                     # http://localhost:3000
```

Without Supabase variables the site runs on the built-in **sample catalog** (read-only). Without Cloudflare variables the Studio uses the free Pollinations fallback (text-to-image only). `AI_PROVIDER=demo` gives offline, clearly labelled illustrations for development.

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
| `CF_ACCOUNT_ID` | **server only** | Cloudflare account ID (free account, no card) |
| `CF_API_TOKEN` | **server only** | Cloudflare API token with the *Workers AI* permission. With both set, FLUX.2 [klein] handles text-to-image and photo editing |
| `CF_IMAGE_MODEL` | server | Default `@cf/black-forest-labs/flux-2-klein-4b` |
| `AI_PROVIDER` | server | `auto` (default), `demo`, or `cloudflare-only` |
| `DAILY_GENERATIONS_PER_USER` | server | Fair-use images per user per day (default 12) |
| `GENERATIONS_PER_MINUTE` | server | Per-user rate limit (default 6) |

Never commit secrets. On Vercel set them under **Project → Settings → Environment Variables**.

## Database

Migrations live in `supabase/migrations`. Apply them with the Supabase CLI (`supabase db push`) or the SQL editor, then run `supabase/seed.sql` for the sample catalog.

Key rules enforced in the database:
- Catalog tables (`manufacturers`, `vehicles`, `vehicle_assets`) are readable by everyone and writable only by admins.
- Designs are owner-only unless the owner shares them (`link` or `public`). Reference images are always private.
- There are no credits or payments. `images_today()` powers a fair-use daily limit; version state changes go through `start_version` / `complete_version` / `fail_version`.
- Emails in `admin_emails` become admins on sign-up.

## Architecture

```
Browser ──► Next.js on Vercel (pages + /api/v1 route handlers)
              │  Supabase JS (user's JWT → RLS)
              ├──► Supabase Postgres / Auth / Storage
              ├──► AI provider chain ──► Cloudflare Workers AI (FLUX.2 klein) → Pollinations fallback
              └──► Wikimedia Commons (photos) · Sketchfab (360° embeds)
```

Generation flow: the client posts to `/api/v1/projects/:id/generations`; the server interprets the prompt into a structured **TransformationPlan**, checks the daily fair-use limit, downsizes the reference photo to the model's 512 px input limit, and generates the images inside the request (typically 5–30 s). Images are stored as WebP in the user's private Storage folder. If Cloudflare's free daily allowance is spent, the next provider in the chain is used and the result says so. Failed runs don't count against the limit.

See `docs/DECISIONS.md` for the reasoning, services, costs and roadmap.

## Project structure

```
src/
  app/(site)/        public site, explore, vehicle pages, garage, admin
  app/(workspace)/   immersive AI Studio
  app/api/v1/        REST API (web + future mobile apps)
  components/        ui · layout · vehicle · studio · garage · admin
  lib/ai/            plan interpreter, prompt compiler, moderation, providers (cloudflare, pollinations, demo)
  lib/assets/        Wikimedia Commons importer, Sketchfab 360° search
  lib/i18n/          locales (en complete; ur/ar previews), RTL support
  data/              sample catalog (clearly labelled)
supabase/            migrations + seed
tests/               unit tests
```

## Legal

AI outputs are creative visual concepts, not engineering designs, and imply no manufacturer endorsement. Vehicle names identify vehicles only. Every imported image stores its source, author and licence.
