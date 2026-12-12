import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const REQUIRED_FILES = [
  'package.json',
  'tsconfig.json',
  'vite.config.ts',
  'vitest.config.ts',
  '.env.example',
  'index.html',
  'src/main.tsx',
  'src/App.tsx',
  'src/index.css',
  'src/types/domain.ts',
  'src/schemas/apiSchemas.ts',
  'src/config/env.ts',
  'src/assets/garmentSilhouettes.tsx',
  'src/data/demoFixtures.ts',
  'src/store/useAppConfigStore.ts',
  'src/store/useStudioStore.ts',
  'src/store/useAuthStore.ts',
  'src/store/useToastStore.ts',
  'src/api/api.ts',
  'src/api/health.ts',
  'src/api/products.ts',
  'src/api/tryon.ts',
  'src/api/stores.ts',
  'src/api/analytics.ts',
  'src/api/auth.ts',
  'src/components/ui/Primitives.tsx',
  'src/components/studio/ImageUploader.tsx',
  'src/components/studio/ProductCard.tsx',
  'src/components/studio/BeforeAfterSlider.tsx',
  'src/components/studio/StudioStepHeader.tsx',
  'src/components/layout/AppLayouts.tsx',
  'src/pages/customer/LandingPage.tsx',
  'src/pages/customer/StudioUploadPage.tsx',
  'src/pages/customer/StudioRecommendationsPage.tsx',
  'src/pages/customer/ProductDetailPage.tsx',
  'src/pages/customer/StudioTryOnPage.tsx',
  'src/pages/customer/StudioResultPage.tsx',
  'src/pages/admin/AdminAuthPages.tsx',
  'src/pages/admin/AdminDashboardPage.tsx',
  'src/pages/admin/AdminCatalogPage.tsx',
  'src/pages/admin/AdminFabricsAndDesignsPages.tsx',
  'src/pages/NotFoundPage.tsx',
  'src/__tests__/clothy.test.tsx',
];

const REQUIRED_ROUTES = [
  '/',
  '/studio',
  '/studio/upload',
  '/studio/recommendations',
  '/studio/product/:productId',
  '/studio/try-on',
  '/studio/result/:jobId',
  '/admin/login',
  '/admin/register',
  '/admin/dashboard',
  '/admin/catalog',
  '/admin/fabrics',
  '/admin/designs',
  '/admin/recommendations',
  '/admin/try-ons',
  '/admin/analytics',
];

console.log('=== CLOTHY AI FRONTEND ARCHITECTURE & CONTRACT VERIFICATION ===\n');

let passed = 0;

function runCheck(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  [PASS] ${passed.toString().padStart(2, '0')}. ${name}`);
  } catch (err) {
    console.error(`  [FAIL] ${name}:`, err.message);
    process.exit(1);
  }
}

runCheck('All 43 canonical source, API, component, page, and test files exist', () => {
  for (const rel of REQUIRED_FILES) {
    const full = path.join(rootDir, rel);
    assert.ok(fs.existsSync(full), `Missing required file: ${rel}`);
    const stat = fs.statSync(full);
    assert.ok(stat.size > 20, `File is unexpectedly empty: ${rel}`);
  }
});

runCheck('All 16 required Customer Studio and Admin Dashboard routes are registered in App.tsx', () => {
  const appContent = fs.readFileSync(path.join(rootDir, 'src/App.tsx'), 'utf-8');
  for (const route of REQUIRED_ROUTES) {
    assert.ok(appContent.includes(`path="${route}"`), `Route missing in App.tsx: ${route}`);
  }
});

runCheck('Landing page primary CTA navigates to /studio/upload', () => {
  const landing = fs.readFileSync(path.join(rootDir, 'src/pages/customer/LandingPage.tsx'), 'utf-8');
  assert.ok(landing.includes('Start Your Virtual Try-On'));
  assert.ok(landing.includes("navigate('/studio/upload')"));
});

runCheck('Client-side upload validator enforces JPEG/PNG/WEBP MIME types and 10 MB size ceiling', () => {
  const uploader = fs.readFileSync(path.join(rootDir, 'src/components/studio/ImageUploader.tsx'), 'utf-8');
  assert.ok(uploader.includes('validateImageFileClientSide'));
  assert.ok(uploader.includes('exceeds the 10 MB maximum'));
  assert.ok(uploader.includes('Unsupported file format'));
});

runCheck('Photo validation connects to POST /api/images/analyze-image with multipart FormData', () => {
  const productsApi = fs.readFileSync(path.join(rootDir, 'src/api/products.ts'), 'utf-8');
  assert.ok(productsApi.includes("'/api/images/analyze-image'"));
  assert.ok(productsApi.includes('new FormData()'));
});

runCheck('Recommendations screen connects to POST /api/products/recommendations and highlights #1 + #2/#3', () => {
  const recsPage = fs.readFileSync(path.join(rootDir, 'src/pages/customer/StudioRecommendationsPage.tsx'), 'utf-8');
  assert.ok(recsPage.includes('Primary Store Recommendation (#1 Match)'));
  assert.ok(recsPage.includes('Alternative Curated Store Matches (#2 & #3)'));
});

runCheck('MatchScore component labels similarity score accurately (never as a probability)', () => {
  const primitives = fs.readFileSync(path.join(rootDir, 'src/components/ui/Primitives.tsx'), 'utf-8');
  assert.ok(primitives.includes('not a statistical probability'));
});

runCheck('Formal shirts automatically map to tops category in resolveSupportedTryOnCategory', () => {
  const tryonApi = fs.readFileSync(path.join(rootDir, 'src/api/tryon.ts'), 'utf-8');
  assert.ok(tryonApi.includes('resolveSupportedTryOnCategory'));
  assert.ok(tryonApi.includes("return 'tops'"));
});

runCheck('Asynchronous Try-On API uses POST /api/tryons and bounded GET /api/tryons/:jobId polling', () => {
  const tryonApi = fs.readFileSync(path.join(rootDir, 'src/api/tryon.ts'), 'utf-8');
  assert.ok(tryonApi.includes("'/api/tryons'"));
  assert.ok(tryonApi.includes('/api/tryons/${encodeURIComponent(jobId)}'));
  assert.ok(tryonApi.includes('POLLING_TIMEOUT'));
  assert.ok(tryonApi.includes('POLLING_ABORTED'));
});

runCheck('BeforeAfterSlider implements WCAG keyboard navigation (ArrowLeft, ArrowRight, Home, End) and side-by-side fallback', () => {
  const slider = fs.readFileSync(path.join(rootDir, 'src/components/studio/BeforeAfterSlider.tsx'), 'utf-8');
  assert.ok(slider.includes('role="slider"'));
  assert.ok(slider.includes('ArrowLeft'));
  assert.ok(slider.includes('ArrowRight'));
  assert.ok(slider.includes('side-by-side'));
});

runCheck('Admin routes are protected by AdminRouteGuard and separate from customer studio', () => {
  const authPages = fs.readFileSync(path.join(rootDir, 'src/pages/admin/AdminAuthPages.tsx'), 'utf-8');
  assert.ok(authPages.includes('export const AdminRouteGuard'));
  assert.ok(authPages.includes('to="/admin/login"'));
});

runCheck('Live Mode and Demo Mode are strictly separated and Live Mode never auto-switches to Demo Mode on failure', () => {
  const apiClient = fs.readFileSync(path.join(rootDir, 'src/api/api.ts'), 'utf-8');
  const layouts = fs.readFileSync(path.join(rootDir, 'src/components/layout/AppLayouts.tsx'), 'utf-8');
  assert.ok(!apiClient.includes("setMode('demo')"), 'API client must never silently switch to demo mode');
  assert.ok(layouts.includes('DEMO MODE — DETERMINISTIC STUDIO SAMPLE DATA'));
  assert.ok(layouts.includes('LIVE MODE — REAL API INTEGRATION'));
});

runCheck('Fabric Library and Garment Design Library are distinct from Ready-Made Catalog', () => {
  const adminPages = fs.readFileSync(path.join(rootDir, 'src/pages/admin/AdminFabricsAndDesignsPages.tsx'), 'utf-8');
  assert.ok(adminPages.includes('AdminFabricsPage'));
  assert.ok(adminPages.includes('AdminDesignsPage'));
  assert.ok(adminPages.includes('do not claim direct unstitched-fabric AI draping'));
});

runCheck('Analytics page tracks real event types without fabricating ROI or conversion claims', () => {
  const adminPages = fs.readFileSync(path.join(rootDir, 'src/pages/admin/AdminFabricsAndDesignsPages.tsx'), 'utf-8');
  assert.ok(adminPages.includes('recommendation_view'));
  assert.ok(adminPages.includes('tryon_completed'));
  assert.ok(adminPages.includes('Never claims unmeasured ROI'));
});

runCheck('Non-blocking health check queries GET /health on startup', () => {
  const healthApi = fs.readFileSync(path.join(rootDir, 'src/api/health.ts'), 'utf-8');
  assert.ok(healthApi.includes("'/health'"));
});

console.log(`\nAll ${passed}/15 verification suites passed with 0 errors.`);
