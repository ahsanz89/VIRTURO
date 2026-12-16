# VIRTURO — decisions, services and costs

_Last updated 16 December 2026._

## Services in use

| Service | Used for | Plan | Cost now | When it changes |
|---|---|---|---|---|
| **Vercel** | Hosting the Next.js site and API | Hobby (free) | $0 | Hobby is for non-commercial use only. Move to **Pro, $20/month per member**, before charging users or running ads. Pro also raises function duration to 800 s. |
| **Supabase** (`virturo`, region ap-south-1 Mumbai) | Postgres, Auth, Storage | Free | $0 | Free projects pause after 7 days without activity and have 500 MB database / 50k MAU. Move to **Pro, $25/month**, before public launch (daily backups, no pausing). |
| **fal.ai** | AI image generation and editing; future image-to-3D | Pay as you go | ~$0.08 per image (Nano Banana 2 at 1K) | Needs an account with credit and `FAL_KEY` in Vercel. ~$10 covers ~125 images. |
| **GitHub** (`ahsanz89/VIRTURO`) | Source code, CI | Free | $0 | — |
| **Wikimedia Commons** | Licensed vehicle photos (CC0 / PD / CC BY / CC BY-SA) | Free API | $0 | — |
| **Khronos glTF Sample Assets** | CC0 3D model for the viewer demo | Free | $0 | — |

No paid subscription has been started. Payments for VIRTURO plans are prepared in the data model but not enabled.

## Key decisions

**AI provider — fal.ai.** One key gives access to the strongest current editing models (Google Nano Banana 2, FLUX Kontext/FLUX.2, OpenAI GPT Image) and to image-to-3D models (Hunyuan 3D, Tripo, Trellis), which matches the phased AI-to-3D plan. fal's queue API with status polling means no long-running Vercel functions and no separate worker. The app talks to an `ImageProvider` interface (`src/lib/ai/providers`), so switching or adding a direct OpenAI/BFL/Google adapter is one file.

**Backend — Next.js route handlers + Supabase instead of a separate NestJS service.** The earlier plan proposed NestJS + Redis + a worker. With fal's queue doing the long-running work, the extra server and queue would cost money and add operations without benefit at this stage. The API is still versioned (`/api/v1`), validated with Zod, and accepts bearer tokens, so iOS/Android apps can use it unchanged. Supabase gives Postgres, Auth (email now; Google/Apple ready) and Storage from one vendor with row-level security enforced in the database.

**Prompt understanding.** A deterministic interpreter (`src/lib/ai/plan.ts`) turns each request into a structured `TransformationPlan` (body mode and changes, paint HEX/finish, interior, accessories, proportions, style, what to preserve, camera). The plan is stored with every version and the user's exact words are always sent too. An LLM interpreter can replace it behind the same function later.

**Vehicle imagery and licensing.** The catalog starts with 36 clearly labelled sample vehicles. Until licensed photos exist, VIRTURO's own illustrations are shown and labelled. Admins can import photos from Wikimedia Commons in one click; only commercial-use licences are accepted, author/licence/source are stored per image and shown on the vehicle page, and ShareAlike images are kept out of AI inputs. Sketchfab's Download API (CC models) is the planned 3D source; it requires each end user to sign in with Sketchfab and to display the licence, so it is a Phase 3 integration.

**Languages.** English is complete. Urdu and Arabic are previews: navigation and key labels are translated and the whole layout flips to right-to-left (`dir="rtl"`, logical CSS properties throughout). Missing strings fall back to English.

**Caching.** Next.js Cache Components is turned off for now because most pages read the signed-in session. Enabling it later means wrapping session reads in `<Suspense>` and marking catalog reads with `use cache`.

## Configuration record

| Item | Value |
|---|---|
| Supabase project | `ffterbezgjwzvyjcedqr` (ap-south-1) |
| Storage buckets | `references` (private, 10 MB, png/jpeg/webp), `generations` (private, 20 MB) |
| Admin email | ahsan.zaheer009@gmail.com (in `admin_emails`) |
| Welcome credits | 30 per new account; 1 credit = 1 image |
| Rate limit | 6 generations per user per minute |
| Generation timeout | 10 minutes, then auto-refund |

## Roadmap status

| Phase | Status |
|---|---|
| 1 Foundation (design system, home, explore, detail, auth, garage, admin) | Built |
| 2 AI visual creation (both modes, refine, variations, compare, history, references, share) | Built — live once `FAL_KEY` is set |
| 3 Advanced customisation | Body/paint/interior/wheels panels built; 3D viewer with repaint built; parametric 3D next |
| 4 Community | Public gallery, share links and reporting built; likes, comments, follows and remix next |
| 5 Advanced platform | Image-to-3D via fal, subscriptions, business tools — not started |
