export const SHOPIFY_STORE_DOMAIN = 'u15sy4-jh.myshopify.com';

/**
 * Centralized mapping from local product slugs to verified public Shopify product URLs.
 * If a product URL is missing or fails domain/path validation, Order via Shopify is disabled.
 */
export const SHOPIFY_PRODUCT_URLS: Readonly<Record<string, string>> = {
  'mixed-dry-fruit':
    'https://u15sy4-jh.myshopify.com/products/mixed-dry-fruit-gud',
  badam: 'https://u15sy4-jh.myshopify.com/products/badam-gud-almond-jaggery',
  kaju: 'https://u15sy4-jh.myshopify.com/products/kaju-gud-cashew-jaggery',
  akhrot: 'https://u15sy4-jh.myshopify.com/products/akhrot-gud-walnut-jaggery',
  pista: 'https://u15sy4-jh.myshopify.com/products/pista-gud-pistachio-jaggery',
  original:
    'https://u15sy4-jh.myshopify.com/products/original-gud-natural-jaggery',
  'til-peanut':
    'https://u15sy4-jh.myshopify.com/products/til-peanut-gud-sesame-peanut-jaggery',
};

/**
 * Validates that a configured Shopify URL:
 * - Uses HTTPS
 * - Strictly matches the verified Shopify store domain (prevents open redirects)
 * - Has no embedded credentials
 * - Targets a /products/ path (or store root when allowStoreRoot is true) without traversal
 */
export function validateShopifyProductUrl(
  rawUrl: string | undefined,
  allowedDomain = SHOPIFY_STORE_DOMAIN,
  allowStoreRoot = false
): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:') return null;
  if (parsed.username || parsed.password) return null;
  if (parsed.hostname.toLowerCase() !== allowedDomain.toLowerCase()) {
    return null;
  }
  if (parsed.pathname.includes('..')) return null;

  if (allowStoreRoot && (parsed.pathname === '/' || parsed.pathname === '')) {
    return parsed.toString();
  }

  if (
    !parsed.pathname.startsWith('/products/') ||
    parsed.pathname.length <= '/products/'.length
  ) {
    return null;
  }

  return parsed.toString();
}

export function getShopifyProductUrl(slug: string): string | null {
  const normalized = slug.trim().toLowerCase();
  return validateShopifyProductUrl(SHOPIFY_PRODUCT_URLS[normalized]);
}

export function getShopifyStoreUrl(): string | null {
  return validateShopifyProductUrl(
    `https://${SHOPIFY_STORE_DOMAIN}`,
    SHOPIFY_STORE_DOMAIN,
    true
  );
}
