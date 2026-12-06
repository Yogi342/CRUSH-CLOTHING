export interface AtelierCategoryDef {
  id: 'dresses' | 'sets' | 'tops' | 'bottoms' | 'outerwear';
  number: string;
  title: string;
  shortTitle: string;
  tagline: string;
  badge: string;
  keywords: string[];
}

export const ATELIER_CATEGORIES: AtelierCategoryDef[] = [
  {
    id: 'dresses',
    number: '01',
    title: 'Dresses & Gowns',
    shortTitle: 'Dresses',
    tagline: 'Mini silhouettes, daytime cotton & sculptural evening drapery.',
    badge: 'Signature Drop',
    keywords: ['dress', 'gown', 'mini', 'midi', 'maxi', 'sundress', 'slip', 'romper'],
  },
  {
    id: 'sets',
    number: '02',
    title: 'Sets & Co-ords',
    shortTitle: 'Sets',
    tagline: 'Harmonious two-piece ensembles & coordinated Atelier pairings.',
    badge: 'Effortless Pairs',
    keywords: ['set', 'co-ord', 'coord', 'two-piece', 'two piece', 'matching', 'loungewear'],
  },
  {
    id: 'tops',
    number: '03',
    title: 'Tops & Knitwear',
    shortTitle: 'Tops',
    tagline: 'Woven shirting, artisanal knits & contoured essential layers.',
    badge: 'Atelier Core',
    keywords: ['top', 'shirt', 'blouse', 'tee', 't-shirt', 'knit', 'sweater', 'camisole', 'cami', 'tank', 'bodysuit', 'crop', 'corset'],
  },
  {
    id: 'bottoms',
    number: '04',
    title: 'Denim & Bottoms',
    shortTitle: 'Bottoms',
    tagline: 'High-waisted tailoring, structured denim & fluid trousers.',
    badge: 'Tailored Fit',
    keywords: ['bottom', 'denim', 'jean', 'pant', 'trouser', 'skirt', 'short', 'legging'],
  },
  {
    id: 'outerwear',
    number: '05',
    title: 'Outerwear',
    shortTitle: 'Outerwear',
    tagline: 'Sculpted coats, tailored blazers & transitional Atelier layers.',
    badge: 'Atelier Layers',
    keywords: ['outerwear', 'jacket', 'coat', 'blazer', 'trench', 'hoodie', 'puffer', 'cardigan', 'vest', 'parka'],
  },
];

interface CategorizableProduct {
  title?: string | null;
  productType?: string | null;
  tags?: string[] | null;
  collections?: {
    nodes?: Array<{handle?: string | null; title?: string | null}>;
  } | null;
}

/**
 * Checks whether a Shopify product belongs to a target category handle,
 * inspecting collection membership, productType, tags, and title keywords.
 */
export function matchesCategory(
  product: CategorizableProduct | null | undefined,
  categoryHandle: string,
): boolean {
  if (!product) return false;
  const catLower = (categoryHandle || '').toLowerCase().trim();
  if (!catLower || catLower === 'all') return true;

  // 1. Direct Shopify collection handle match
  const collectionNodes = product.collections?.nodes || [];
  if (
    collectionNodes.some(
      (col) =>
        col?.handle?.toLowerCase() === catLower ||
        col?.title?.toLowerCase() === catLower,
    )
  ) {
    return true;
  }

  const def = ATELIER_CATEGORIES.find(
    (c) =>
      c.id === catLower ||
      c.shortTitle.toLowerCase() === catLower ||
      c.title.toLowerCase().includes(catLower),
  );

  const keywords = def
    ? def.keywords
    : [catLower.replace(/es$/, '').replace(/s$/, '')];

  const searchable = [
    product.productType || '',
    ...(product.tags || []),
    product.title || '',
  ]
    .join(' ')
    .toLowerCase();

  return keywords.some((kw) => {
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`\\b${escaped}s?\\b`, 'i').test(searchable);
  });
}

/**
 * Resolves the primary Atelier category for a live Shopify product.
 */
export function resolveProductCategory(
  product: CategorizableProduct | null | undefined,
): AtelierCategoryDef | null {
  if (!product) return null;
  for (const cat of ATELIER_CATEGORIES) {
    if (matchesCategory(product, cat.id)) {
      return cat;
    }
  }
  return null;
}

/**
 * Smart color hex resolver for luxury garment color swatches.
 */
export function resolveColorHex(colorName: string): string {
  const n = (colorName || '').toLowerCase().trim();
  const palette: Record<string, string> = {
    'khaki color': '#C3B091',
    khaki: '#C3B091',
    brown: '#5C4033',
    'dark brown': '#3B2F2F',
    espresso: '#3B2F2F',
    black: '#141210',
    noir: '#141210',
    white: '#FFFFFF',
    ivory: '#F9F9F8',
    'chalk ivory': '#F9F9F8',
    cream: '#FDFBF7',
    beige: '#E8DCCA',
    oatmeal: '#E2D8C8',
    taupe: '#B38B6D',
    sand: '#D2B48C',
    camel: '#C19A6B',
    stone: '#D8D5CE',
    'soft stone': '#D8D5CE',
    charcoal: '#36454F',
    grey: '#808080',
    gray: '#808080',
    navy: '#0A192F',
    blue: '#1E3A8A',
    denim: '#3B5998',
    'light blue': '#93C5FD',
    olive: '#556B2F',
    sage: '#9DC183',
    green: '#1B4D3E',
    emerald: '#097969',
    burgundy: '#800020',
    wine: '#722F37',
    red: '#A31D1D',
    rust: '#B7410E',
    rose: '#E8C5C8',
    pink: '#F4C2C2',
    terracotta: '#D97443',
    tan: '#D2B48C',
    chocolate: '#4A2C2A',
    apricot: '#F5CBA7',
    champagne: '#E8DFD3',
  };

  if (palette[n]) return palette[n];
  for (const [key, hex] of Object.entries(palette)) {
    if (n.includes(key)) return hex;
  }
  return '#A09D94';
}
