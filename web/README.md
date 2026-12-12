# Clothy AI — Digital Fashion Studio & Store Management (`apps/web`)

Canonical frontend package for **Clothy AI**, an AI-powered, store-specific fashion recommendation and virtual try-on platform for physical retail stores and bespoke fabric/cut-piece businesses.

---

## 1. Quick Start (Extract into `C:\Users\RUSHIKESH\clothy-vton\apps\web`)

```powershell
cd C:\Users\RUSHIKESH\clothy-vton\apps\web
cp .env.example .env
npm install
npm run verify
npm run dev
```

The development server starts at `http://localhost:5173` and proxies `/api` and `/health` to `http://localhost:3000`.

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts Vite development server on port `5173` |
| `npm run build` | Runs TypeScript check (`tsc -b`) and builds production bundle (`dist/`) |
| `npm run typecheck` | Runs `tsc --noEmit` across all TypeScript modules |
| `npm run lint` | Runs ESLint across `.ts` and `.tsx` files |
| `npm run test` | Runs the 15-scenario Vitest + React Testing Library suite |
| `npm run verify` | Runs the zero-dependency Node architectural & contract verification suite |

---

## 2. Operating Modes: Live Mode vs. Demo Mode

Controlled via `VITE_APP_MODE` (`live` | `demo`) and switchable explicitly via the top bar:

* **Live Mode (`VITE_APP_MODE=live`)**:
  * Connects strictly to `VITE_API_BASE_URL` (default `http://localhost:3000`).
  * Runs a non-blocking `GET /health` check on startup.
  * Surfaces network and missing-endpoint (`404`/`501`) errors honestly via `ErrorState` and **never silently switches to Demo Mode or fabricates data**.
* **Demo Mode (`VITE_APP_MODE=demo`)**:
  * Displays a persistent burgundy `DEMO MODE — DETERMINISTIC STUDIO SAMPLE DATA (NO LIVE WRITES)` banner across every page.
  * Provides store-scoped sample catalogs, fabric swatches, garment design templates, recommendation logs, and asynchronous try-on polling transitions (`queued` → `processing` → `completed` / `failed`).
  * Prevents writing demo data to the live backend.

---

## 3. Verified Route Map

### Customer Fashion Studio
* `/` — Editorial Landing Page (`LandingPage.tsx`)
* `/studio` → redirects cleanly to `/studio/upload`
* `/studio/upload` — Step 1 & 2: Drag-and-Drop / File Picker / WebRTC Camera Upload & `POST /api/images/analyze-image` Validation (`StudioUploadPage.tsx`)
* `/studio/recommendations` — Step 3 & 4: Store Catalog Matching & Top-3 Recommendations (`StudioRecommendationsPage.tsx`)
* `/studio/product/:productId` — Garment Specification & Size Selection (`ProductDetailPage.tsx`)
* `/studio/try-on` — Step 5: Digital Fitting Room & Bounded Async Polling (`StudioTryOnPage.tsx`)
* `/studio/result/:jobId` — Interactive Before/After Comparison Slider & Side-by-Side Result View (`StudioResultPage.tsx`)

### Store Owner / Staff Management Dashboard
* `/admin/login` — Store Admin Sign-In (`AdminLoginPage.tsx`)
* `/admin/register` — Store Tenant Registration (`AdminRegisterPage.tsx`)
* `/admin/dashboard` — Fact-Based Store Overview (`AdminDashboardPage.tsx`)
* `/admin/catalog` — Ready-Made Garment Catalog Management (`AdminCatalogPage.tsx`)
* `/admin/fabrics` — Unstitched Fabric & Cut-Piece Swatch Library (`AdminFabricsPage.tsx`)
* `/admin/designs` — Bespoke Garment Design Template Library (`AdminDesignsPage.tsx`)
* `/admin/recommendations` — Store Recommendation Audit Trail (`AdminRecommendationsPage.tsx`)
* `/admin/try-ons` — Asynchronous Try-On Job Monitor (`AdminTryOnsPage.tsx`)
* `/admin/analytics` — Verified Studio Telemetry Analytics (`AdminAnalyticsPage.tsx`)
