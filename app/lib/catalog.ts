export interface AtelierCategoryDef {
  id: 'dresses' | 'sets' | 'tops' | 'bottoms' | 'beachwear' | 'partywear';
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
    title: 'Dresses',
    shortTitle: 'Dresses',
    tagline: 'Daytime cotton minis, shirt dresses, knit dresses & everyday silhouettes.',
    badge: 'Signature Drop',
    keywords: [
      'dress',
      'dresses',
      'gown',
      'mini dress',
      'midi dress',
      'maxi dress',
      'sundress',
      'shirt dress',
      'sweater dress',
      'romper',
      'jumpsuit',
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
      'skirt set',
      'skort set',
      '2pcs set',
    ],
  },
  {
    id: 'tops',
    number: '03',
    title: 'Tops & Knitwear',
    shortTitle: 'Tops',
    tagline: 'Woven tops, blouses, camis, sweaters, cardigans & tailored layers.',
    badge: 'Atelier Core',
    keywords: [
      'top',
      'tops',
      'round neck top',
      'shirt',
      'blouse',
      'tee',
      't-shirt',
      't shirt',
      'knit',
      'sweater',
      'cardigan',
      'sweatshirt',
      'camisole',
      'cami',
      'tank',
      'bodysuit',
      'coat',
      'blazer',
      'jacket',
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
      'leggings',
      'shorts',
      'sweatpants',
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
      'swim set',
      'cover-up',
      'cover up',
      'bikini',
      'resort',
      'sarong',
    ],
  },
  {
    id: 'partywear',
    number: '06',
    title: 'Party Wear',
    shortTitle: 'Party Wear',
    tagline: 'Sequin minis, satin cowl-neck gowns, velvet dresses & cocktail statements.',
    badge: 'Evening Edit',
    keywords: [
      'party wear',
      'partywear',
      'party dress',
      'evening dress',
      'cocktail',
      'sequin',
      'glitter',
      'rhinestone',
      'feather',
      'velvet',
    ],
  },
];

export interface CuratedCollectionDef {
  handle: string;
  group: 'occasion' | 'length' | 'color' | 'highlight';
  title: string;
  shortTitle: string;
  tagline: string;
  keywords: string[];
  swatchHex?: string;
}

export const CURATED_COLLECTIONS: CuratedCollectionDef[] = [
  // Shop by Occasion
  {
    handle: 'wedding-guest',
    group: 'occasion',
    title: 'Wedding Guest Edit',
    shortTitle: 'Wedding Guest',
    tagline: 'Satin midis, flowing maxis, floral wraps & refined evening silhouettes.',
    keywords: ['maxi', 'midi', 'satin', 'floral', 'wrap', 'cowl', 'slip', 'pleated', 'halter', 'chiffon', 'lace', 'gown', 'evening'],
  },
  {
    handle: 'cocktail-party',
    group: 'occasion',
    title: 'Cocktail & Party',
    shortTitle: 'Cocktail & Party',
    tagline: 'Sequin minis, velvet silhouettes, statement cutouts & after-dark tailoring.',
    keywords: ['party', 'cocktail', 'sequin', 'glitter', 'velvet', 'rhinestone', 'feather', 'cutout', 'bodycon', 'satin mini'],
  },
  {
    handle: 'vacation-resort',
    group: 'occasion',
    title: 'Vacation & Resort',
    shortTitle: 'Vacation & Resort',
    tagline: 'Sunlit sundresses, crochet cover-ups, resort sets & breathable getaway layers.',
    keywords: ['beach', 'swim', 'resort', 'sundress', 'linen', 'crochet', 'cover', 'tropical', 'floral', 'bikini', 'sarong', 'vacation'],
  },
  {
    handle: 'work-casual',
    group: 'occasion',
    title: 'Work & Everyday',
    shortTitle: 'Work & Everyday',
    tagline: 'Tailored blazers, shirt dresses, wide-leg trousers & elevated daily knitwear.',
    keywords: ['shirt dress', 'blazer', 'trouser', 'tailored', 'knit', 'cardigan', 'wide-leg', 'wide leg', 'blouse', 'cotton', 'sweater', 'vest'],
  },
  // Shop by Length
  {
    handle: 'maxi-dresses',
    group: 'length',
    title: 'Maxi Dresses',
    shortTitle: 'Maxi',
    tagline: 'Floor-skimming silhouettes designed for effortless elongation and movement.',
    keywords: ['maxi', 'floor length', 'long dress', 'gown'],
  },
  {
    handle: 'midi-dresses',
    group: 'length',
    title: 'Midi Dresses',
    shortTitle: 'Midi',
    tagline: 'Versatile calf-length dresses that transition seamlessly from day to evening.',
    keywords: ['midi', 'tea length', 'calf'],
  },
  {
    handle: 'mini-dresses',
    group: 'length',
    title: 'Mini Dresses',
    shortTitle: 'Mini',
    tagline: 'Sculptural above-the-knee silhouettes with crisp modern proportions.',
    keywords: ['mini', 'short dress', 'above knee'],
  },
  // Shop by Color
  {
    handle: 'color-black',
    group: 'color',
    title: 'Little Black Edit',
    shortTitle: 'Black',
    tagline: 'Timeless noir dresses, tailored separates, and monochrome evening staples.',
    keywords: ['black', 'noir', 'obsidian', 'onyx'],
    swatchHex: '#141210',
  },
  {
    handle: 'color-white',
    group: 'color',
    title: 'Ivory & White Edit',
    shortTitle: 'White & Ivory',
    tagline: 'Crisp chalk ivory, bridal white, and luminous cream silhouettes.',
    keywords: ['white', 'ivory', 'cream', 'chalk', 'off-white'],
    swatchHex: '#F9F9F8',
  },
  {
    handle: 'color-pink',
    group: 'color',
    title: 'Blush & Rose Edit',
    shortTitle: 'Pink & Rose',
    tagline: 'Soft blush, dusty rose, and vibrant magenta statement pieces.',
    keywords: ['pink', 'blush', 'rose', 'coral', 'magenta', 'fuchsia'],
    swatchHex: '#FFC0CB',
  },
  {
    handle: 'color-blue',
    group: 'color',
    title: 'Cobalt & Sky Edit',
    shortTitle: 'Blue & Navy',
    tagline: 'From crisp coastal sky tones to deep midnight navy.',
    keywords: ['blue', 'navy', 'cobalt', 'sky', 'denim', 'teal', 'royal'],
    swatchHex: '#1D4ED8',
  },
  {
    handle: 'color-green',
    group: 'color',
    title: 'Emerald & Sage Edit',
    shortTitle: 'Green & Sage',
    tagline: 'Botanical sage, olive neutrals, and rich evening emerald.',
    keywords: ['green', 'emerald', 'sage', 'olive', 'mint'],
    swatchHex: '#2E6F40',
  },
  {
    handle: 'color-brown',
    group: 'color',
    title: 'Espresso & Neutral Edit',
    shortTitle: 'Brown & Neutral',
    tagline: 'Warm coffee, camel, taupe, and sand tonal wardrobe essentials.',
    keywords: ['brown', 'coffee', 'espresso', 'beige', 'khaki', 'taupe', 'camel', 'tan', 'sand'],
    swatchHex: '#4E3629',
  },
  // Highlights
  {
    handle: 'best-sellers',
    group: 'highlight',
    title: 'Best Sellers',
    shortTitle: 'Best Sellers',
    tagline: 'Our most-requested silhouettes, customer favorites, and signature atelier pieces.',
    keywords: [],
  },
  {
    handle: 'back-in-stock',
    group: 'highlight',
    title: 'Back in Stock',
    shortTitle: 'Back in Stock',
    tagline: 'Freshly restocked favorites ready to ship from our catalog.',
    keywords: [],
  },
];

export function getCuratedCollectionMeta(handle: string): CuratedCollectionDef | null {
  const raw = (handle || '').toLowerCase().trim();
  return CURATED_COLLECTIONS.find((c) => c.handle === raw) || null;
}

interface CategorizableProduct {
  title?: string | null;
  productType?: string | null;
  tags?: string[] | null;
  availableForSale?: boolean;
  options?: Array<{name?: string | null; optionValues?: Array<{name?: string | null}>; values?: string[]}> | null;
  variants?: {
    nodes?: Array<{
      availableForSale?: boolean;
      selectedOptions?: Array<{name?: string | null; value?: string | null}>;
    }>;
  } | null;
  collections?: {
    nodes?: Array<{handle?: string | null; title?: string | null}>;
  } | null;
}

export function normalizeCategoryHandle(
  handle: string,
): AtelierCategoryDef['id'] | null {
  const raw = (handle || '').toLowerCase().trim();
  if (raw === 'outerwear' || raw === 'party-wear' || raw === 'partywear') {
    return 'partywear';
  }
  if (raw === 'dress' || raw === 'dresses') return 'dresses';
  if (
    raw === 'set' ||
    raw === 'sets' ||
    raw === 'cordsets' ||
    raw === 'two-piece' ||
    raw === 'two-piece-sets'
  ) {
    return 'sets';
  }
  if (raw === 'top' || raw === 'tops') return 'tops';
  if (raw === 'bottom' || raw === 'bottoms') return 'bottoms';
  if (raw === 'beach' || raw === 'beachwear' || raw === 'swimwear') {
    return 'beachwear';
  }
  const match = ATELIER_CATEGORIES.find(
    (c) =>
      c.id === raw ||
      c.shortTitle.toLowerCase() === raw ||
      c.title.toLowerCase() === raw,
  );
  return match?.id ?? null;
}

function getCategoryById(id: AtelierCategoryDef['id']): AtelierCategoryDef {
  return ATELIER_CATEGORIES.find((c) => c.id === id) || ATELIER_CATEGORIES[0];
}

/**
 * Resolves the single authoritative Atelier category for a live Shopify product.
 * Inspects garment title & productType together to correct Shopify mis-tags
 * (e.g., cover-up dresses stay in Beachwear, evening/sequin dresses go to Party Wear,
 * shirt dresses mis-tagged as tops move to Dresses, T-shirts mis-tagged as dresses move to Tops).
 */
export function resolveProductCategory(
  product: CategorizableProduct | null | undefined,
): AtelierCategoryDef | null {
  if (!product) return null;

  const title = (product.title || '').toLowerCase().trim();
  const pType = (product.productType || '').toLowerCase().trim();
  const tagsText = (product.tags || []).join(' ').toLowerCase();
  const combined = `${title} ${pType} ${tagsText}`;

  const isDressTitle =
    /\b(dress|gown|sundress|romper|jumpsuit)\b/i.test(title) ||
    /\bmidi\s+dre\b/i.test(title);
  const isTwoPieceSetTitle =
    !/fake\s+two[\s-]?piece/i.test(title) &&
    (/\b(two[\s-]?piece|cordsets?|co-ord|2pcs\s+set|matching\s+set)\b/i.test(title) ||
      /\b(?:and|&)\s+(?:wide[-\s]?leg\s+|elastic\s+waist\s+|high-waisted\s+|drawstring\s+|casual\s+|relaxed\s+fit\s+|floral\s+|bubble\s+|midi\s+|maxi\s+|lace\s+|flare\s+)*(?:pants?|shorts?|skirts?|skorts?|trousers?|leggings?|joggers?).*\bset\b/i.test(
        title,
      ) ||
      /\b(?:pants?|shorts?|skirt|skort|sweater|lounge|active|swim)\s+set\b/i.test(title));

  // 1. Beachwear & Resort (covers one-piece swimwear, swim sets & cover-up dresses cleanly)
  if (
    pType.includes('beach') ||
    pType.includes('swim') ||
    /\b(swimwear|swim\s*set|bikini|cover[-\s]?up|sarong|tankini|monokini)\b/i.test(
      title,
    ) ||
    /\b(swimwear|beachwear)\b/i.test(tagsText)
  ) {
    return getCategoryById('beachwear');
  }

  // 2. Fake two-piece single camisole/top (explicitly a single top, not a set)
  if (/fake\s+two[\s-]?piece/i.test(title)) {
    return getCategoryById('tops');
  }

  // 3. Sets & Co-ords (includes TWO PIECE, cordsets, and mis-tagged sets like Vest + Pants Set)
  if (
    pType.includes('two piece') ||
    pType.includes('cordset') ||
    isTwoPieceSetTitle
  ) {
    return getCategoryById('sets');
  }

  // 4. Party Wear (all PARTY WEAR productType + evening, sequin, glitter, rhinestone, velvet dresses)
  const isPartyEveningDress =
    pType.includes('party') ||
    (isDressTitle &&
      /\b(party|evening|cocktail|prom|sequin\w*|glitter\w*|rhinestone\w*|feather\s+trim|velvet)\b/i.test(
        title,
      ));
  if (isPartyEveningDress) {
    return getCategoryById('partywear');
  }

  // 5. Explicit T-shirts / shirts / tops / coats mis-tagged as DRESS or tops
  const isPureTopTitle =
    !isDressTitle &&
    /\b(t[-\s]?shirt|tee|blouse|camisole|cami|tank|sweater|cardigan|sweatshirt|hoodie|coat|jacket|pullover|shift\s+top|crop\s+top)\b/i.test(
      title,
    );
  if (isPureTopTitle) {
    return getCategoryById('tops');
  }

  // 6. Everyday & Tailored Dresses (includes dresses mis-tagged as tops or sphagetti strap)
  if (
    isDressTitle ||
    pType === 'dress' ||
    pType === 'dress 2' ||
    pType.includes('sphagetti') ||
    pType.includes('spaghetti')
  ) {
    return getCategoryById('dresses');
  }

  // 7. Denim & Bottoms
  if (
    pType.includes('bottom') ||
    /\b(jeans?|denim\s+shorts?|shorts?|pants?|trousers?|skirts?|skorts?|leggings?|sweatpants?|joggers?)\b/i.test(
      title,
    )
  ) {
    return getCategoryById('bottoms');
  }

  // 8. Tops & Knitwear
  if (
    pType.includes('top') ||
    pType.includes('sweater') ||
    /\b(top|shirt|blouse|tee|t-?shirt|knit|sweater|cardigan|coat|blazer|jacket|cami|tank|vest)\b/i.test(
      combined,
    )
  ) {
    return getCategoryById('tops');
  }

  return null;
}

/**
 * Checks whether a Shopify product belongs to a target category handle.
 * Uses strict single-category resolution so dresses never leak into tops
 * and beachwear cover-up dresses stay exclusively in beachwear.
 */
export function optimizeImageUrl(
  url: string | null | undefined,
  width: number = 600,
): string {
  if (!url) return '';
  if (!url.includes('cdn.shopify.com')) return url;
  if (/[?&]width=/.test(url)) return url;
  return `${url}${url.includes('?') ? '&' : '?'}width=${width}`;
}

export function extractProductColors(product: CategorizableProduct | null | undefined): string[] {
  if (!product) return [];
  const colors = new Set<string>();
  const colorOpt = product.options?.find((o) => /colou?r/i.test(o.name || ''));
  if (colorOpt?.optionValues?.length) {
    for (const v of colorOpt.optionValues) {
      if (v?.name && v.name !== 'Default Title') colors.add(v.name.trim());
    }
  } else if (colorOpt?.values?.length) {
    for (const v of colorOpt.values) {
      if (v && v !== 'Default Title') colors.add(v.trim());
    }
  }
  for (const variant of product.variants?.nodes || []) {
    for (const opt of variant.selectedOptions || []) {
      if (/colou?r/i.test(opt.name || '') && opt.value && opt.value !== 'Default Title') {
        colors.add(opt.value.trim());
      }
    }
  }
  return Array.from(colors);
}

export function extractProductSizes(product: CategorizableProduct | null | undefined): string[] {
  if (!product) return [];
  const sizes = new Set<string>();
  for (const variant of product.variants?.nodes || []) {
    if (variant.availableForSale === false) continue;
    for (const opt of variant.selectedOptions || []) {
      if (/size/i.test(opt.name || '') && opt.value && opt.value !== 'Default Title') {
        sizes.add(opt.value.trim().toUpperCase());
      }
    }
  }
  if (sizes.size === 0) {
    const sizeOpt = product.options?.find((o) => /size/i.test(o.name || ''));
    for (const v of sizeOpt?.optionValues || []) {
      if (v?.name && v.name !== 'Default Title') sizes.add(v.name.trim().toUpperCase());
    }
    for (const v of sizeOpt?.values || []) {
      if (v && v !== 'Default Title') sizes.add(v.trim().toUpperCase());
    }
  }
  return Array.from(sizes);
}

export function extractProductLength(product: CategorizableProduct | null | undefined): 'Maxi' | 'Midi' | 'Mini' | null {
  if (!product) return null;
  const text = `${product.title || ''} ${(product.tags || []).join(' ')}`.toLowerCase();
  if (/\b(maxi|floor[\s-]length|long dress|gown)\b/i.test(text)) return 'Maxi';
  if (/\b(midi|tea[\s-]length)\b/i.test(text)) return 'Midi';
  if (/\b(mini|short dress)\b/i.test(text)) return 'Mini';
  return null;
}

export function matchesCategory(
  product: CategorizableProduct | null | undefined,
  categoryHandle: string,
): boolean {
  if (!product) return false;
  const catLower = (categoryHandle || '').toLowerCase().trim();
  if (!catLower || catLower === 'all') return true;

  const curated = getCuratedCollectionMeta(catLower);
  if (curated) {
    if (curated.handle === 'best-sellers') {
      return Boolean(product.availableForSale ?? true);
    }
    if (curated.handle === 'back-in-stock') {
      const hasAvailableVariant = product.variants?.nodes?.some((v) => v.availableForSale);
      return Boolean(hasAvailableVariant ?? product.availableForSale ?? true);
    }
    const title = (product.title || '').toLowerCase();
    const pType = (product.productType || '').toLowerCase();
    const tags = (product.tags || []).join(' ').toLowerCase();
    const colorsText = extractProductColors(product).join(' ').toLowerCase();
    const combined = `${title} ${pType} ${tags} ${colorsText}`;

    if (curated.group === 'length') {
      const length = extractProductLength(product);
      if (curated.handle === 'maxi-dresses') return length === 'Maxi';
      if (curated.handle === 'midi-dresses') return length === 'Midi';
      if (curated.handle === 'mini-dresses') return length === 'Mini';
    }
    if (curated.group === 'color') {
      return curated.keywords.some((kw) => new RegExp(`\\b${kw}\\b`, 'i').test(`${title} ${colorsText} ${tags}`));
    }
    if (curated.handle === 'wedding-guest') {
      const resolvedCat = resolveProductCategory(product)?.id;
      if (resolvedCat !== 'dresses' && resolvedCat !== 'partywear') {
        return false;
      }
      return curated.keywords.some((kw) => new RegExp(`\\b${kw}\\b`, 'i').test(combined));
    }
    if (curated.handle === 'cocktail-party') {
      const resolvedCat = resolveProductCategory(product)?.id;
      if (
        resolvedCat !== 'partywear' &&
        resolvedCat !== 'dresses' &&
        !(resolvedCat === 'sets' && /\b(sequin|velvet|satin|party|cocktail|lace)\b/i.test(combined))
      ) {
        return false;
      }
      return curated.keywords.some((kw) => combined.includes(kw));
    }
    if (curated.handle === 'vacation-resort') {
      if (/\b(sweater|turtleneck|blazer|velvet|coat|hoodie)\b/i.test(title)) {
        return false;
      }
      return curated.keywords.some((kw) => combined.includes(kw));
    }
    return curated.keywords.some((kw) => combined.includes(kw));
  }

  const targetId = normalizeCategoryHandle(catLower);
  if (targetId) {
    const resolved = resolveProductCategory(product);
    if (resolved) {
      return resolved.id === targetId;
    }
  }

  // Direct Shopify collection fallback for custom store collections
  const collectionNodes = product.collections?.nodes || [];
  return collectionNodes.some(
    (col) =>
      col?.handle?.toLowerCase() === catLower ||
      col?.title?.toLowerCase() === catLower,
  );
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
    coffee: '#4E3629',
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
    'light gray': '#D1D5DB',
    'light grey': '#D1D5DB',
    grey: '#808080',
    gray: '#808080',
    'dark blue': '#172554',
    navy: '#0A192F',
    'peacock blue': '#0E7490',
    'sky blue': '#7DD3FC',
    'light blue': '#93C5FD',
    blue: '#1E3A8A',
    denim: '#3B5998',
    'army green': '#4B5320',
    olive: '#556B2F',
    sage: '#9DC183',
    'dark green': '#14532D',
    'emerald green': '#047857',
    emerald: '#097969',
    green: '#1B4D3E',
    burgundy: '#800020',
    wine: '#722F37',
    scarlet: '#B91C1C',
    red: '#A31D1D',
    rust: '#B7410E',
    orange: '#EA580C',
    yellow: '#EAB308',
    'taro purple': '#8B5CF6',
    'light purple': '#C4B5FD',
    purple: '#6D28D9',
    violet: '#7C3AED',
    'rose red': '#BE123C',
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

export interface GalleryImageLike {
  id?: string | null;
  url: string;
  altText?: string | null;
  width?: number | null;
  height?: number | null;
}

export interface VariantLike {
  image?: GalleryImageLike | null;
  selectedOptions?: Array<{name: string; value: string}>;
}

const COLOR_PREFIX_QUALIFIERS = [
  'dark',
  'light',
  'deep',
  'pale',
  'pastel',
  'royal',
  'sky',
  'navy',
  'baby',
  'hot',
  'dusty',
  'olive',
  'army',
  'emerald',
  'ocean',
  'peacock',
  'wine',
  'rose',
  'taro',
  'milky',
  'coffee',
];

function getColorSearchTerms(colorName: string): string[] {
  const clean = (colorName || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return [];

  const terms = new Set<string>([clean]);
  const noColorSuffix = clean.replace(/\s+color$/, '').trim();
  if (noColorSuffix) terms.add(noColorSuffix);

  for (const t of [...terms]) {
    if (t.includes('gray')) terms.add(t.replace(/gray/g, 'grey'));
    if (t.includes('grey')) terms.add(t.replace(/grey/g, 'gray'));
  }

  return [...terms];
}

function scoreImageForColor(
  img: GalleryImageLike,
  colorName: string,
): number {
  const alt = (img.altText || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const urlPath = (img.url || '').split('?')[0].toLowerCase();
  const fileName = urlPath.split('/').pop() || '';

  if (alt.includes('sizechart') || alt.includes('size chart') || fileName.includes('sizechart')) {
    return -1000;
  }

  const terms = getColorSearchTerms(colorName);
  let bestScore = 0;

  for (const term of terms) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const isSingleWord = !term.includes(' ');
    const exactStartRe = new RegExp(`^${escaped}(?:\\s|[-_]|$)`, 'i');
    const wordRe = new RegExp(`\\b${escaped}\\b`, 'i');

    if (alt) {
      if (exactStartRe.test(alt)) {
        bestScore = Math.max(bestScore, 120);
      } else if (wordRe.test(alt)) {
        // Avoid matching plain "Blue" against "Dark Blue" when "Dark Blue" is a different shade
        const hasOtherQualifier =
          isSingleWord &&
          COLOR_PREFIX_QUALIFIERS.some((q) =>
            new RegExp(`\\b${q}\\s+${escaped}\\b`, 'i').test(alt),
          );
        bestScore = Math.max(bestScore, hasOtherQualifier ? 25 : 85);
      }
    }

    const slug = term.replace(/\s+/g, '-');
    const slugRe = new RegExp(`(?:^|[-_/])${slug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:[-_.]|$)`, 'i');
    if (slugRe.test(fileName)) {
      const hasOtherQualifier =
        isSingleWord &&
        COLOR_PREFIX_QUALIFIERS.some((q) =>
          fileName.includes(`${q}-${slug}`),
        );
      bestScore = Math.max(bestScore, hasOtherQualifier ? 20 : 75);
    }
  }

  if (bestScore <= 0) return 0;

  // Prefer front-facing hero pose inside the matched color group
  if (/\bfront\b/i.test(alt) || fileName.includes('-front')) bestScore += 25;
  else if (/\bangled\b/i.test(alt) || fileName.includes('-angled')) bestScore += 16;
  else if (/\bstanding\b|\bwalking\b/i.test(alt)) bestScore += 12;
  else if (/\bseated\b/i.test(alt)) bestScore += 8;
  else if (/\bback\b/i.test(alt) || fileName.includes('-back')) bestScore += 2;

  return bestScore;
}

/**
 * Resolves the true product image URL for a given color option.
 * Fixes Shopify products where all color variants share a duplicate default variant.image
 * even though distinct color-wise photos exist in the product gallery (matched via altText/filename).
 */
export function resolveColorImageUrl({
  colorName,
  colorOptionName,
  variants = [],
  images = [],
  allColorValues = [],
}: {
  colorName: string;
  colorOptionName?: string;
  variants?: VariantLike[];
  images?: GalleryImageLike[];
  allColorValues?: string[];
}): string | null {
  if (!colorName) return images[0]?.url || null;

  const isColorOpt = (name: string) =>
    colorOptionName ? name === colorOptionName : /colou?r/i.test(name);

  // Detect whether Shopify's variant.image links are duplicated across multiple colors
  const colorToVariantUrl = new Map<string, string>();
  for (const v of variants) {
    if (!v.image?.url) continue;
    const cVal = v.selectedOptions?.find((so) => isColorOpt(so.name))?.value;
    if (cVal && !colorToVariantUrl.has(cVal)) {
      colorToVariantUrl.set(cVal, v.image.url);
    }
  }

  const assignedUrls = Array.from(colorToVariantUrl.values());
  const distinctVariantUrlCount = new Set(assignedUrls).size;
  const totalColors = allColorValues.length || colorToVariantUrl.size;
  const hasDuplicateVariantImages =
    totalColors > 1 && distinctVariantUrlCount < totalColors;

  const variantForColor = variants.find(
    (v) =>
      Boolean(v.image?.url) &&
      v.selectedOptions?.some(
        (so) => isColorOpt(so.name) && so.value === colorName,
      ),
  );
  const directVariantUrl = variantForColor?.image?.url || null;

  // Score all gallery images for this specific color
  let bestGalleryImg: GalleryImageLike | null = null;
  let bestGalleryScore = 0;
  for (const img of images) {
    if (!img?.url) continue;
    const score = scoreImageForColor(img, colorName);
    if (score > bestGalleryScore) {
      bestGalleryScore = score;
      bestGalleryImg = img;
    }
  }

  // If Shopify variant images are duplicated or missing (or point to wrong color), prefer color-matched gallery image
  if (bestGalleryImg && bestGalleryScore >= 50) {
    if (!directVariantUrl || hasDuplicateVariantImages) {
      return bestGalleryImg.url;
    }
    if (variantForColor?.image) {
      const directScore = scoreImageForColor(variantForColor.image, colorName);
      if (directScore <= 0 && bestGalleryScore >= 80) {
        return bestGalleryImg.url;
      }
    }
  }

  return directVariantUrl || bestGalleryImg?.url || null;
}

/**
 * Reorders product gallery images so photos matching the active selected color
 * appear first (front pose -> angled/walking -> back), keeping all gallery media accessible.
 */
export function orderGalleryByColor<T extends GalleryImageLike>(
  images: T[],
  activeColor?: string | null,
): T[] {
  if (!images || images.length <= 1 || !activeColor) return images;

  const scored = images.map((img, idx) => ({
    img,
    idx,
    score: scoreImageForColor(img, activeColor),
  }));

  const hasColorMatches = scored.some((s) => s.score >= 50);
  if (!hasColorMatches) return images;

  return [...scored]
    .sort((a, b) => {
      const aMatch = a.score >= 50 ? 1 : 0;
      const bMatch = b.score >= 50 ? 1 : 0;
      if (aMatch !== bMatch) return bMatch - aMatch;
      if (aMatch === 1 && a.score !== b.score) return b.score - a.score;
      // Keep size charts at the very end
      const aSize = a.score <= -500 ? 1 : 0;
      const bSize = b.score <= -500 ? 1 : 0;
      if (aSize !== bSize) return aSize - bSize;
      return a.idx - b.idx;
    })
    .map((s) => s.img);
}
