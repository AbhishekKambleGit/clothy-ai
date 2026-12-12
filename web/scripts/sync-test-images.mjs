import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(__dirname, '..');
const imagesDir = path.join(webRoot, 'public', 'test_images');

function readEnvApiBaseUrl() {
  const envPath = path.join(webRoot, '.env');
  if (!fs.existsSync(envPath)) return 'http://localhost:3000';
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    if (trimmed.startsWith('VITE_API_BASE_URL=')) {
      return trimmed.slice('VITE_API_BASE_URL='.length).trim().replace(/\/+$/, '');
    }
  }
  return 'http://localhost:3000';
}

const TEST_CATALOG_ITEMS = [
  {
    file: 'emerald-tartan-plaid.jpg',
    storeId: 'store-royal-menswear-solapur',
    sku: 'RMW-SH-601',
    name: 'Heritage Emerald Tartan Plaid Oxford Shirt',
    category: 'tops',
    subCategory: 'Formal Shirt',
    price: 2890,
    stockCount: 12,
    silhouetteType: 'formal-shirt',
    colorName: 'Forest Emerald Tartan',
    colorHex: '#1E4D3B',
    material: '100% Brushed Twill Oxford Cotton',
    fitType: 'Tailored Structured Fit',
    description:
      'Blackwatch emerald and navy tartan plaid button-down shirt with crisp yellow-crimson windowpane accents.',
  },
  {
    file: 'navy-windowpane-plaid.jpg',
    storeId: 'store-royal-menswear-solapur',
    sku: 'RMW-SH-602',
    name: 'Midnight Navy Windowpane Check Shirt',
    category: 'tops',
    subCategory: 'Formal Shirt',
    price: 2790,
    stockCount: 10,
    silhouetteType: 'formal-shirt',
    colorName: 'Midnight Navy Check',
    colorHex: '#1F2E4D',
    material: '100% Combed Two-Ply Cotton Flannel',
    fitType: 'Tailored Regular Fit',
    description:
      'Deep navy plaid shirt with crisp white windowpane checks, spread collar, and convertible rolled cuffs.',
  },
  {
    file: 'buttercream-yellow-linen.jpg',
    storeId: 'store-royal-menswear-solapur',
    sku: 'RMW-SH-603',
    name: 'Buttercream Pastel Linen Button-Down Shirt',
    category: 'tops',
    subCategory: 'Formal Shirt',
    price: 3050,
    stockCount: 9,
    silhouetteType: 'linen-shirt',
    colorName: 'Pastel Buttercream',
    colorHex: '#F3E7A2',
    material: '100% Breathable European Linen',
    fitType: 'Tailored Structured Fit',
    description:
      'Sunlit buttercream yellow linen shirt featuring a clean button-down collar and tailored chest pocket.',
  },
  {
    file: 'emerald-bengal-stripe.jpg',
    storeId: 'store-royal-menswear-solapur',
    sku: 'RMW-SH-604',
    name: 'Emerald & Chalk Bengal Stripe Oxford Shirt',
    category: 'tops',
    subCategory: 'Formal Shirt',
    price: 2690,
    stockCount: 15,
    silhouetteType: 'formal-shirt',
    colorName: 'Emerald Bengal Stripe',
    colorHex: '#1E7A56',
    material: '100% Two-Ply Pinpoint Oxford Cotton',
    fitType: 'Tailored Structured Fit',
    description:
      'Crisp emerald and chalk vertical Bengal stripe formal shirt with button-down collar and barrel cuffs.',
  },
];

async function main() {
  const baseUrl = readEnvApiBaseUrl();
  const headers = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'Bypass-Tunnel-Reminder': 'true',
    'ngrok-skip-browser-warning': 'true',
  };

  console.log(`Syncing test_images inventory to ${baseUrl}...`);
  // Deactivate all built-in Stage 9 placeholder shirts so only test_images shirts remain active
  for (const legacyId of [
    'prod-slp-shirt-001',
    'prod-slp-shirt-002',
    'prod-slp-shirt-003',
    'prod-slp-shirt-004',
    'prod-pun-shirt-006',
    'prod-mum-shirt-007',
  ]) {
    try {
      const patchRes = await fetch(`${baseUrl}/api/admin/products/${legacyId}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ isActive: false, inStock: false }),
      });
      if (patchRes.ok) {
        console.log(`  [removed] ${legacyId} deactivated`);
      }
    } catch {
      // Ignore if absent
    }
  }

  const existingRes = await fetch(
    `${baseUrl}/api/products?storeId=store-royal-menswear-solapur`,
    { headers }
  );
  if (!existingRes.ok) {
    throw new Error(`GET /api/products failed with HTTP ${existingRes.status}`);
  }
  const existing = await existingRes.json();
  const existingSkus = new Set((Array.isArray(existing) ? existing : []).map((p) => p.sku));

  for (const item of TEST_CATALOG_ITEMS) {
    if (existingSkus.has(item.sku)) {
      console.log(`  [skip] ${item.sku} (${item.name}) already in live inventory`);
      continue;
    }

    const filePath = path.join(imagesDir, item.file);
    const b64 = fs.readFileSync(filePath).toString('base64');
    const dataUrl = `data:image/jpeg;base64,${b64}`;

    const createRes = await fetch(`${baseUrl}/api/admin/products`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        storeId: item.storeId,
        sku: item.sku,
        name: item.name,
        category: item.category,
        subCategory: item.subCategory,
        price: item.price,
        currency: 'INR',
        stockCount: item.stockCount,
        inStock: true,
        isActive: true,
        imageUrl: dataUrl,
        silhouetteType: item.silhouetteType,
        colorName: item.colorName,
        colorHex: item.colorHex,
        material: item.material,
        fitType: item.fitType,
        availableSizes: ['38', '40', '42', '44'],
        description: item.description,
      }),
    });

    if (!createRes.ok) {
      const errText = await createRes.text();
      throw new Error(`POST /api/admin/products failed for ${item.sku}: HTTP ${createRes.status} ${errText}`);
    }
    const created = await createRes.json();
    console.log(`  [added] ${created.sku} -> id=${created.id} (${created.name})`);
  }

  console.log('Done! Verify at /studio/upload, /studio/recommendations, or /admin/catalog.');
}

main().catch((err) => {
  console.error('Sync failed:', err);
  process.exit(1);
});
