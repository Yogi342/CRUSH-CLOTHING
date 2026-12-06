export interface AtelierCategoryDef {
  id: 'dresses' | 'sets' | 'tops' | 'bottoms' | 'beachwear' | 'outerwear';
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
    title: 'Dresses & Party Wear',
    shortTitle: 'Dresses',
    tagline: 'Daytime cotton minis, evening gowns & party wear silhouettes.',
    badge: 'Signature Drop',
    keywords: [
      'dress',
      'dresses',
      'party wear',
      'gown',
      'mini',
      'midi',
      'maxi',
      'sundress',
      'slip',
      'romper',
      'sphagetti strap',
      'spaghetti strap',
    ],
  },
  {
    id: 'sets',
    number: '02',
    title: 'Sets & Co-ords',
    shortTitle: 'Sets',
    tagline: 'Two-piece ensembles, cordsets & coordinated tailored pairings.',
    badge: 'Effortless Pairs',
    keywords: [
      'two piece',
      'two-piece',
      'two piece sets',
      'cordset',
      'cordsets',
      'co-ord',
      'coord',
      'matching set',
      'shorts set',
      'pants set',
      'swim set',
      'set',
    ],
  },
  {
    id: 'tops',
    number: '03',
    title: 'Tops & Knitwear',
    shortTitle: 'Tops',
    tagline: 'Woven tops, round-neck silhouettes, sweaters & sculpted layers.',
    badge: 'Atelier Core',
    keywords: [
      'top',
      'tops',
      'round neck top',
      'shirt',
      'blouse',
      'tee',
      't-shirt',
      'knit',
      'sweater',
      'camisole',
      'cami',
      'tank',
      'bodysuit',
      'crop',
      'corset',
    ],
  },
  {
    id: 'bottoms',
    number: '04',
    title: 'Denim & Bottoms',
    shortTitle: 'Bottoms',
    tagline: 'Structured denim, wide-leg trousers, skirts & everyday bottoms.',
    badge: 'Tailored Fit',
    keywords: [
      'bottom',
      'bottoms',
      'denim',
      'jean',
      'jeans',
      'pant',
      'pants',
      'trouser',
      'trousers',
      'skirt',
      'skirts',
      'skort',
      'legging',
    ],
  },
  {
    id: 'beachwear',
    number: '05',
    title: 'Beachwear & Resort',
    shortTitle: 'Beachwear',
    tagline: 'Cutout swimwear, crochet cover-ups & sunlit resort pieces.',
    badge: 'Resort Edit',
    keywords: [
      'beachwear',
      'swimwear',
      'swim',
      'cover-up',
      'cover up',
      'bikini',
      'resort',
    ],
  },
  {
    id: 'outerwear',
    number: '06',
    title: 'Outerwear',
    shortTitle: 'Outerwear',
    tagline: 'Sculpted coats, tailored blazers & transitional Atelier layers.',
    badge: 'Atelier Layers',
    keywords: [
      'outerwear',
      'jacket',
      'coat',
      'blazer',
      'trench',
      'hoodie',
      'puffer',
      'cardigan',
      'vest',
      'parka',
    ],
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

function hasKeywordMatch(text: string, keywords: string[]): boolean {
  if (!text) return false;
  return keywords.some((kw) => {
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`\\b${escaped}s?\\b`, 'i').test(text);
  });
}

/**
 * Checks whether a Shopify product belongs to a target category handle,
 * inspecting collection membership, Shopify productType, tags, and title.
 */
export function matchesCategory(
  product: CategorizableProduct | null | undefined,
  categoryHandle: string,
): boolean {
  if (!product) return false;
  const catLower = (categoryHandle || '').toLowerCase().trim();
  if (!catLower || catLower === 'all') return true;

  // 1. Direct Shopify collection handle/title match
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

  const pType = (product.productType || '').toLowerCase().trim();
  if (pType && hasKeywordMatch(pType, keywords)) {
    return true;
  }

  const tagsText = (product.tags || []).join(' ').toLowerCase();
  if (tagsText && hasKeywordMatch(tagsText, keywords)) {
    return true;
  }

  const titleText = (product.title || '').toLowerCase();
  return hasKeywordMatch(titleText, keywords);
}

/**
 * Resolves the primary Atelier category for a live Shopify product,
 * prioritizing explicit productType before multi-word title matches.
 */
export function resolveProductCategory(
  product: CategorizableProduct | null | undefined,
): AtelierCategoryDef | null {
  if (!product) return null;

  const pType = (product.productType || '').toLowerCase().trim();
  if (pType) {
    // Check sets before tops/bottoms/dresses for exact productType like "TWO PIECE SETS"
    const priorityOrder: AtelierCategoryDef['id'][] = [
      'sets',
      'beachwear',
      'outerwear',
      'bottoms',
      'tops',
      'dresses',
    ];
    for (const id of priorityOrder) {
      const def = ATELIER_CATEGORIES.find((c) => c.id === id);
      if (def && hasKeywordMatch(pType, def.keywords)) {
        return def;
      }
    }
  }

  const fallbackOrder: AtelierCategoryDef['id'][] = [
    'sets',
    'beachwear',
    'outerwear',
    'dresses',
    'bottoms',
    'tops',
  ];
  for (const id of fallbackOrder) {
    const def = ATELIER_CATEGORIES.find((c) => c.id === id);
    if (def && matchesCategory(product, def.id)) {
      return def;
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
