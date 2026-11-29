# Collage Creations

The storefront for [collagecreations.org](https://collagecreations.org): customers upload photos and order a printed **photo mosaic** – one large image (a photo, a word, or a symbol such as a heart) made out of many small photos. The API that builds the collages and takes payment is a separate Django and Celery project in a private repository.

![Collage Creations home page](docs/screenshots/home.png)

<p><img src="docs/screenshots/order-size.png" alt="Choosing the print size, with a scale comparison" width="49%"> <img src="docs/screenshots/photo-size.png" alt="Choosing the size of the small photos, compared with a US quarter" width="49%"></p>

<p><img src="docs/screenshots/light-dark-preview.png" alt="Light and dark preview of a heart collage, where each square can be flipped" width="49%"></p>

## Why it exists

A photo mosaic - one big image made of many small photos - is tedious to build by hand, because each small photo has to be matched to the part of the picture it fills. This site lets a customer upload photos, pick a size, see a watermarked preview and order a print, with no design work. The collage itself is built by the backend.

## The customer flow

1. **Pick a type** – a collage of a photo, of a word, or of a symbol (heart, paw, rings, flower), or an order of regular prints.
2. **Choose the main image, text or symbol**, the output size and the size of the small photos.
3. **Upload and crop the small photos** (touch-friendly crop screen with zoom).
4. **Create** – the backend builds the collage and the page shows real progress while it works.
5. **Preview** – a watermarked preview; signing in lets you save it and come back to it later.
6. **Check out** with Stripe (shipping and tax are calculated by the backend), then **download** or wait for delivery.

Other pages: sign-in (Google, Microsoft or an emailed code), my orders with reorder, saved collages, account settings with data export and deletion, tips, support tickets, and the legal pages. There is also a small **admin area** for orders and support tickets.

## How it fits together

The sketch below is the short version; [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) has diagrams of the system, how a collage is built and followed to completion, and the checkout.

```
Browser: this React single-page app (static hosting)
   │  JSON over HTTPS
   ▼
Django REST API ───────────── Stripe (card payments)
   │          │
   │          └─ Celery worker (Redis queue): matches photos to the grid with OpenCV, NumPy and Pillow,
   │             reporting progress that the page polls for the progress bar
   ▼
PostgreSQL (accounts, orders)      Object storage (customer images)
```

The backend is where the hard parts live:

- **Photo matching.** The main image is split into a grid and each cell gets the small photo whose average colour, measured in all four quadrants, is closest. Text and symbol collages brighten or dim photos to draw the shape.
- **Preview first.** A watermarked preview is built before any payment; the full-resolution file is created only for a paid order, and an hourly job deletes unpaid uploads.
- **One pricing module.** The price shown, the amount charged and the tax all come from the same server-side code.
- **Abuse and access controls.** Rate limits on the payment, discount and support endpoints, and unguessable ids and download tokens for temporary images.
- **Tested without real services.** The backend has more than 250 automated tests, with Stripe, USPS and email mocked.

## Stack

- React 18, TypeScript, Vite 8, React Router 6
- Tailwind CSS, Radix UI primitives, lucide icons, light/dark theme (`next-themes`)
- `react-easy-crop` and `react-image-crop` for cropping, `react-image-file-resizer` for resizing
- Stripe Elements (`@stripe/react-stripe-js`), Sentry for error reporting
- GitHub Pages hosting, deployed by GitHub Actions

## Running it

Requires Node 22.

```bash
npm ci
cp .env.example .env.local     # Windows: copy .env.example .env.local
npm run dev                    # Vite dev server on http://localhost:4000
```

Previews, pricing and checkout need the backend API, which is a private repository, so this repo alone cannot run the full order flow. The API URL defaults to `http://localhost:8000/` (the backend already allows `http://localhost:4000` for CORS), or set `VITE_BACKEND_URL` to point at any server that implements the API. Put a Stripe **publishable test key** in `.env.local` to use the checkout form. `.env.local` is git-ignored.

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server on port 4000 |
| `npm run typecheck` | TypeScript check (what CI runs before building) |
| `npm test` | Unit tests (Vitest + Testing Library); CI runs them before every deploy |
| `npm run build` | Type-check, then build into `build/` |
| `npm run preview` | Serve the production build locally |

Settings are `VITE_*` variables read at build time and bundled into the page, so never put secrets in them. `.env.example` lists them:

| Variable | Purpose |
| --- | --- |
| `VITE_BACKEND_URL` | Base URL of the API, with a trailing slash (defaults to `http://localhost:8000/` in `npm run dev`) |
| `VITE_STRIPE_KEY` | Stripe publishable key |
| `VITE_SENTRY_DSN` | Sentry project DSN (optional) |
| `VITE_GOOGLE_CLIENT_ID`, `VITE_MICROSOFT_CLIENT_ID` | Customer sign-in (default to the production apps' public IDs) |

### Regenerating the screenshots

The images in `docs/screenshots/` come from a script, so a refresh is one command. Start the frontend and the backend (see above), then:

```bash
cd scripts/screenshots
npm ci
npx playwright install chromium
npm run capture              # APP_URL=... to capture another server
```

It walks the home page and the symbol and text order flows at 1440x900 with no sign-in and no customer data, and overwrites the four files. `home.png` is also reduced to a 256-colour palette to keep it small. The script lives in its own `package.json` so the app does not depend on Playwright.

## End-to-end tests

`e2e/` holds browser tests (Playwright) of the customer journey against a real stack: the production build of this app, the API, a Celery worker and Redis. They cover a collage reaching its preview, being refused (too many photos, throttled, busy), paying with Stripe test cards, and staff sign-in. They are separate from `npm test`, never run in this repository's deploy pipeline and never block a deploy; the backend repository's nightly and pull-request workflow runs them. A separate, read-only smoke check of the live site (`e2e/smoke/`) runs after each storefront publish and daily. What is covered, how to run them locally and what they need (including Stripe test keys) is in [e2e/README.md](e2e/README.md).

## API types

The backend publishes `openapi.public.yaml`, a description of every endpoint this site calls (it leaves out the staff outreach API, which the site never uses). A copy lives in [src/api/openapi.public.yaml](src/api/openapi.public.yaml) and the TypeScript types are generated from it into `src/api/schema.d.ts`; services use them through [src/api/types.ts](src/api/types.ts), for example `Schema<"PaymentRequest">`. If the backend changes a field the app uses, the type check fails here instead of the checkout failing for a customer.

```
npm run api:sync -- ../collageCreationsBackend/openapi.public.yaml   # take the backend's latest, regenerate types
npm run api:types                                                     # regenerate types from the copy
npm run api:check                                                     # CI: fail if the types do not match the copy
```

A scheduled workflow, [api-contract.yml](.github/workflows/api-contract.yml), runs every morning: it fetches the backend's current `openapi.public.yaml`, and if it differs from the committed copy it regenerates the types and runs the type check and tests. A red run means the backend changed in a way this site has not caught up with; a yellow warning means the backend changed but the site still builds, so run `npm run api:sync` and commit. It needs a repository secret `BACKEND_SCHEMA_TOKEN`: a fine-grained personal access token with read-only *Contents* access to the backend repository and nothing else.

The generator is installed separately in `tools/api-types` because it needs TypeScript 5 and the app uses a newer one. Every service that talks to the backend uses the generated types, and all backend calls go through `src/lib/networkClient.ts` (`NetworkRequest` for JSON, `NetworkFileRequest` for a purchased image); the only other `fetch` calls read images already in the browser.

## When the server says no or not now

The backend limits what a visitor can ask it to build (see its operations guide), so the preview, resize and build steps can be refused. The site handles each answer the same way, in [src/lib/requestRefused.ts](src/lib/requestRefused.ts):

- **400, a rejected request.** The backend words these for customers ("That image is too large; try one with fewer pixels", "Unsupported size", "Too many photos: at most 600 can be used in one collage"), so the site shows the message as it is.
- **429, too many requests.** `networkClient` throws a `RequestRefusedError` with the wait from `Retry-After` ("You're going a little fast. Please wait about an hour and try again."). It is never retried, because the wait can be an hour.
- **503, the build queue is full.** Starting a collage waits as long as the server asks and tries again, up to three tries, and the loading screen says so ("We're very busy right now, so your collage is waiting its turn..."). If it is still busy it shows the same message as a toast.
- Anything else (a network failure, a 500) keeps the step's own fallback text.

Signed-in customers send `Authorization: Customer <token>` on the preview, resize and build requests. That is how the backend counts them per account at a higher rate than guests, who are counted per address; without it a customer would be limited like a guest. Staff keep their own token. A throttled 429 is deliberately not the raw `{detail}` body: several screens read `error.detail` to mean "your sign-in is stale" and sign the customer out.

## Deployment

Pushing to `main` runs `.github/workflows/deploy.yml`: install, type-check, build (with the three secrets `VITE_BACKEND_URL`, `VITE_STRIPE_KEY` and `VITE_SENTRY_DSN`), then publish `build/` to GitHub Pages under the custom domain `collagecreations.org`. `npm run deploy` does the same from a laptop with `gh-pages`.

## Search

The site is a single-page app on GitHub Pages, which answers any path it has no file for with HTTP 404 (`public/404.html` then redirects in the browser). Search engines read a 404 as "no page", so only the home page was indexable. The build (`searchPages` in `vite.config.ts`, logic in `src/utils/seo.ts`) now writes a real `index.html` for each public page (`/tips/`, `/support/`, `/custom-order/`, `/terms/`, `/privacy/`, `/refund-policy/`) with its own title, description and canonical address, plus `sitemap.xml`. The app boots from the same bundle and the router shows the page as before. `public/robots.txt` keeps the ordering, checkout and account pages out of search. To make another page indexable, add it to `PUBLIC_ROUTES`; tests check that each is a real route, is not blocked by `robots.txt`, and is in the sitemap.

## Visitor counting

The site has no analytics until you turn it on. `src/utils/analytics.ts` adds one cookieless counter script (Umami or Plausible) in production builds only, when these repository **variables** (Settings > Secrets and variables > Actions > Variables; they are public identifiers, not secrets) are set: `VITE_ANALYTICS_PROVIDER` (`umami` or `plausible`) and `VITE_ANALYTICS_SITE_ID` (Umami's website id, or the domain for Plausible), and optionally `VITE_ANALYTICS_SRC` (an https script address, for a self-hosted instance). The next push to `main` builds with them. Links carrying `?utm_source=...&utm_medium=...&utm_campaign=...` show up by source. The privacy policy page describes this. Six funnel events are also counted with `trackEvent` (in the same file): `collage_build_started`, `collage_build_done`, `collage_build_failed`, `payment_started`, `payment_done`, `payment_failed`. They carry no data, staff test builds are skipped, and they show under Events in the Umami dashboard. Visitors to the wizard who never build a collage are the gap between page views and `collage_build_started`.

## Design decisions

- **Server builds the collage; the browser only collects inputs.** Heavy image work and price, shipping and tax calculation all happen on the backend, so the page only displays what the API returns.
- **Progress bar driven by real task progress**, because building a large collage takes long enough that users would otherwise think the page had frozen.
- **Mobile-first layout.** Recent work reworked the crop screen and the size step so the main action stays visible on a phone.
- **Static hosting.** The app is a client-side SPA on GitHub Pages, so there is no server to run for the frontend; `public/404.html` supports client-side routes.
- **Type-checked and tested in CI** before every deploy.

## Limitations

- Test coverage is focused on the network layer, payment requests, sign-in state and the wizard step logic; most page components and the crop screens (which need a real browser) are untested.
- Everything depends on the backend being up, since previews, pricing and checkout all call it.

## License

MIT. See [LICENSE](LICENSE).
