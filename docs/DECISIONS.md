# VIRTURO — free technology stack, costs and limits

_Last updated 16 December 2026. Target running cost: **$0**. No service in this project has a payment method attached, so none of them can bill._

VIRTURO is a personal, non-commercial project. Every service below was chosen because it is either open-source software or has a **permanent free plan with no card on file**. Where a service has limits, the app is built to stay inside them or to degrade gracefully.

## How to read "free"

| Label | Meaning |
|---|---|
| **Free & open source** | Software we run ourselves. No account, no limits beyond our own hardware. |
| **Permanent free plan** | A hosted service with a free plan that does not expire. It has usage limits; when a limit is reached the service stops or slows down — it does **not** start charging, because no card is attached. |
| **Best-effort free** | Free and public, but with no guarantee of availability. Used only as a fallback. |
| **Trial** | Free for a limited time. **Not used anywhere in VIRTURO.** |

## Selected stack

| Area | Choice | Type | Cost | Limits that matter |
|---|---|---|---|---|
| Website + API hosting | **Vercel Hobby** | Permanent free plan | $0 | Personal / non-commercial use only (fits this project). 100 GB bandwidth/month, functions up to 300 s, 1 daily cron job. |
| Database, sign-in, file storage | **Supabase Free** | Permanent free plan | $0 | 500 MB database, 1 GB file storage, 5 GB egress/month, 50,000 monthly users. **Pauses after 7 days without activity** — a daily Vercel cron keeps it awake. Built-in sign-up emails are heavily rate-limited (a few per hour). |
| AI image generation (primary) | **Cloudflare Workers AI** running **FLUX.2 [klein] 4B** | Permanent free plan + Apache-2.0 model | $0 | 10,000 "neurons" per day, shared by all users ≈ 80–100 images/day. Resets daily. Text-to-image **and** editing with up to 4 reference images (each downscaled to ≤ 512 px). The free Workers plan has no paid overage: when the day's allowance is used, requests fail and VIRTURO switches to the fallback. Requires a free Cloudflare account (no card). |
| AI image generation (fallback) | **Pollinations.ai** public endpoint (FLUX) | Best-effort free | $0 | No account. Text-to-image only (no editing), about 1 request per 15 s per server, may add a small watermark, no uptime guarantee. Used automatically when Cloudflare is not configured or its daily allowance is spent. |
| Vehicle photos | **Wikimedia Commons** | Free, openly licensed media | $0 | Only CC0, public-domain, CC BY and CC BY-SA images are imported; author, licence and source are stored and shown. ShareAlike images are display-only (never fed to AI). Not every model has a matching photo. |
| 360° views of real vehicles | **Sketchfab** public embeds | Permanent free (embedding public models) | $0 | Community-made 3D models of real cars, shown in Sketchfab's own viewer with author and licence credit. Models are only displayed — never downloaded or used as AI input (many authors opt out of AI use). Accuracy depends on the creator. |
| Demo 3D model | **Khronos glTF Sample Assets** (ToyCar) | CC0 | $0 | Runs in VIRTURO's own three.js viewer with repainting. |
| Image processing | **sharp** (libvips) | Free & open source (Apache-2.0) | $0 | Resizes AI inputs and stores outputs as WebP (~150 KB each), so 1 GB holds ~6,000 images. |
| Front-end | Next.js, React, Tailwind CSS, three.js, React Three Fiber, Drei, lucide icons, Inter & Sora fonts | Free & open source (MIT / Apache-2.0 / OFL / ISC) | $0 | — |
| Source control & CI | **GitHub** + GitHub Actions | Permanent free plan | $0 | 2,000 CI minutes/month for private repos (unlimited for public). |

### Considered and rejected

| Option | Why not |
|---|---|
| fal.ai, OpenAI, Replicate, BFL API | Pay per image. |
| IMAGIN.studio, Evox, CarsXE (car-image APIs) | Paid licences; IMAGIN also forbids caching or modifying images. |
| Google Gemini API image models | Free API tier has no image-generation quota (requires billing). |
| Hugging Face ZeroGPU Spaces | Free quota is a few requests per day per user; too unreliable to build on. |
| FLUX.1 [dev], FLUX.2 [klein] 9B, FLUX.2 [dev] | Non-commercial licences — usable here, but Apache-2.0 klein 4B avoids any licence risk if plans change. |
| Self-hosting a model on a GPU | Free software, but needs a machine with ≥ 13 GB VRAM running 24/7. The provider interface makes this a drop-in adapter if such a machine becomes available. |

## What changed in the app to stay free

- **No credits, plans or payments.** The credit ledger and paid-plan wording are removed. Fair use is a simple daily limit per user (default 12 images/day) so one person can't use up the shared free AI allowance.
- **Synchronous generation.** FLUX.2 [klein] returns in a few seconds, so images are generated during the request and saved straight to storage — no paid queue or worker.
- **Automatic fallback.** If Cloudflare is not configured or its daily allowance is spent, VIRTURO falls back to Pollinations (text-to-image) and says so on the result.
- **Modular AI.** Providers implement one interface (`src/lib/ai/providers/types.ts`). Adding a self-hosted ComfyUI/diffusers server or a paid provider later is one file plus one environment variable.

## Honest limitations

| Limitation | Effect | Mitigation |
|---|---|---|
| ~80–100 AI images/day in total (Cloudflare free) | Busy days run out | Per-user daily limit; automatic fallback; resets daily |
| Fallback can't edit images | Transform/Refine via fallback regenerates from a description, so the result is less faithful to the original photo | Clearly labelled; Cloudflare handles real edits |
| FLUX.2 [klein] 4B is a compact model | Less detail than paid frontier models, especially for complex structural edits | Structured prompts, multiple variations, refine loop |
| AI inputs limited to 512 px | Fine details of the reference photo are lost | Model re-renders at 1024 px output |
| Cloudflare's output filter rejects images that look like branded vehicles (error 3030) | A request can be refused even for an innocent prompt | Every prompt asks for an unbranded design with no logos, badges or plates; on a refusal VIRTURO retries twice with a new seed and firmer de-branding, then falls back. Tested: a real Hilux photo was repainted with its badge removed in ~4 s |
| Supabase pauses after 7 idle days | Site would stop working | Daily keep-alive cron |
| Supabase sign-up emails rate-limited | Many sign-ups at once may not get confirmation emails | Turn off email confirmation, or add a free SMTP sender later |
| Sketchfab models are community-made | Some details may differ from the real car | Labelled as a community model with a link to the source |
| Not every vehicle has a free photo | Some vehicles show an illustration | Admin "Find licensed photos" retries; Sketchfab thumbnail used where licensed |

## Accounts and access

| Service | Account | Needed from owner |
|---|---|---|
| Vercel | ahsanzaheer009 (Hobby) | — (connected) |
| Supabase | ahsanz89's Org, project `virturo` (ap-south-1) | — (connected) |
| GitHub | `ahsanz89/VIRTURO` | — (connected) |
| Cloudflare | ahsan.zaheer009@gmail.com (free plan) | — (token "VIRTURO Workers AI", Workers AI Read/Write only, stored as a sensitive Vercel variable) |

## Configuration record

| Item | Value |
|---|---|
| Supabase project | `ffterbezgjwzvyjcedqr` (ap-south-1) |
| Storage buckets | `references` (private, 10 MB), `generations` (private, 20 MB) |
| Admin email | ahsan.zaheer009@gmail.com |
| Daily images per user | `DAILY_GENERATIONS_PER_USER` (default 12) |
| AI provider chain | FLUX.2 [klein] 4B (Cloudflare) → FLUX.1 [schnell] (Cloudflare, text only) → Pollinations (text only) |
