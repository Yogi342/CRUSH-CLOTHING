import {useState, useEffect, useMemo, useRef} from 'react';
import {redirect, useLoaderData, useSearchParams, Link, useFetcher, useNavigate} from 'react-router';
import type {Route} from './+types/products.$handle';
import {
  getSelectedProductOptions,
  Analytics,
  Money,
  CartForm,
} from '@shopify/hydrogen';
import {AddToCartButton} from '~/components/AddToCartButton';
import {useAside} from '~/components/Aside';
import {ProductItem} from '~/components/ProductItem';
import {ProductReviewsSection} from '~/components/ProductReviewsSection';
import {SizeAdvisorModal} from '~/components/SizeAdvisorModal';
import {BestiePassNotice} from '~/components/BestiePassModal';
import {DeliveryConfidence} from '~/components/DeliveryConfidence';
import {ReturnConfidence} from '~/components/ReturnConfidence';
import {ProductTrustDetails, type ProductMetafieldDetails} from '~/components/ProductTrustDetails';
import {ProductVideoSection, type ProductVideoItem} from '~/components/ProductVideoSection';
import {FirstOrderOffer} from '~/components/FirstOrderOffer';
import {trackGA4Interaction} from '~/lib/ga4';
import {
  matchesCategory,
  optimizeImageUrl,
  orderGalleryByColor,
  resolveColorHex,
  resolveColorImageUrl,
  resolveProductCategory,
} from '~/lib/catalog';
import {
  identifyTikTokUser,
  trackTikTokAddToWishlist,
  trackTikTokViewContent,
} from '~/lib/tiktok';
import {trackMetaViewContent} from '~/lib/metaPixel';
import {
  mergeGuestWishlistIntoUser,
  readWishlistHandles,
  toggleWishlistHandle,
} from '~/lib/wishlist';
import {buildSeoMeta} from '~/lib/seo';

export const meta: Route.MetaFunction = ({data}) => {
  const product = data?.product;
  const title = product?.title ?? 'Product';
  const desc =
    (product?.seo?.description || product?.description || '').slice(0, 155) ||
    `${title} — Contemporary women's apparel by CRUSH CLOTHING.`;
  const origin = data?.origin || '';
  const price = product?.selectedOrFirstAvailableVariant?.price || product?.priceRange?.minVariantPrice;
  const isAvailable = Boolean(product?.selectedOrFirstAvailableVariant?.availableForSale);

  return buildSeoMeta({
    title: product?.seo?.title?.trim() || `${title} | CRUSH CLOTHING`,
    description: desc,
    url: origin && product?.handle ? `${origin}/products/${product.handle}` : undefined,
    image: product?.featuredImage?.url || product?.images?.nodes?.[0]?.url || null,
    type: 'product',
    priceAmount: price?.amount || null,
    priceCurrency: price?.currencyCode || null,
    availability: isAvailable ? 'instock' : 'oos',
  });
};

export async function loader(args: Route.LoaderArgs) {
  const deferredData = loadDeferredData(args);
  const criticalData = await loadCriticalData(args);
  return {...deferredData, ...criticalData};
}

async function loadCriticalData({context, params, request}: Route.LoaderArgs) {
  const {handle} = params;
  const {storefront, session} = context;
  const origin = new URL(request.url).origin;
  const customUser = session?.get('customUser') as
    | {email?: string}
    | undefined;
  const isLoggedIn = Boolean(session?.get('isDemoClient') || customUser);
  const wishlistUserKey =
    customUser?.email?.toLowerCase() ||
    (session?.get('isDemoClient') ? 'demo-client' : null);

  if (!handle) {
    throw redirect('/collections/all');
  }

  const selectedOptions = getSelectedProductOptions(request);

  const [productResult, relatedResult] = await Promise.all([
    storefront
      .query(PRODUCT_QUERY, {
        cache: storefront.CacheShort(),
        variables: {handle, selectedOptions},
      })
      .catch((error: unknown) => {
        console.error('Error fetching product from Storefront API:', error);
        return null;
      }),
    storefront
      .query(RELATED_PRODUCTS_QUERY, {
        cache: storefront.CacheLong(),
        variables: {first: 24},
      })
      .catch(() => null),
  ]);

  const shopifyProduct: any = productResult?.product ?? null;

  if (!shopifyProduct?.id) {
    throw redirect('/collections/all');
  }

  // Sanitize vendor and tags: ensure supplier/dropship names like Trendsi never appear
  if (shopifyProduct) {
    shopifyProduct.vendor = 'CRUSH ATELIER';
    if (shopifyProduct.tags) {
      shopifyProduct.tags = shopifyProduct.tags.filter(
        (t: string) => !/trendsi/i.test(t) && !/overseas/i.test(t),
      );
    }
  }

  // Related pieces prioritization (same category first)
  let related: any[] = [];
  const resolvedCat = resolveProductCategory(shopifyProduct);
  const candidates = (relatedResult?.products?.nodes || []).filter(
    (p: any) => p.handle !== handle,
  );
  if (resolvedCat) {
    const sameCategory = candidates.filter((p: any) =>
      matchesCategory(p, resolvedCat.id),
    );
    const others = candidates.filter(
      (p: any) => !matchesCategory(p, resolvedCat.id),
    );
    related = [...sameCategory, ...others].slice(0, 4);
  } else {
    related = candidates.slice(0, 4);
  }

  return {
    origin,
    country: storefront.i18n.country,
    product: shopifyProduct,
    related,
    isLoggedIn,
    wishlistUserKey,
  };
}

function extractShopifyNumericId(gid?: string | null): string {
  if (!gid) return '';
  const parts = String(gid).split('/');
  return parts[parts.length - 1] || '';
}

function buildProductStructuredData({
  origin,
  country,
  product,
  variants,
  meaningfulOptions,
  rawImages,
  images,
  activeVariant,
  price,
  isAvailable,
}: {
  origin: string;
  country: string;
  product: any;
  variants: any[];
  meaningfulOptions: any[];
  rawImages: any[];
  images: any[];
  activeVariant: any;
  price: {amount: string; currencyCode: string};
  isAvailable: boolean;
}) {
  const canonicalUrl = `${origin}/products/${product.handle}`;
  const cleanDescription = (
    product.description || 'CRUSH CLOTHING designer apparel.'
  )
    .replace(/\s+/g, ' ')
    .trim();
  const galleryUrls = Array.from(
    new Set(images.map((img: any) => img?.url).filter(Boolean)),
  ).slice(0, 8);
  const returnPolicy = {
    '@type': 'MerchantReturnPolicy',
    applicableCountry: country || 'US',
    returnPolicyCategory:
      'https://schema.org/MerchantReturnFiniteReturnWindow',
    merchantReturnDays: 7,
    returnMethod: 'https://schema.org/ReturnByMail',
    returnFees: 'https://schema.org/ReturnFeesCustomerResponsibility',
  };

  const colorOption = meaningfulOptions.find((o: any) =>
    /colou?r/i.test(o.name),
  );
  const sizeOption = meaningfulOptions.find((o: any) => /size/i.test(o.name));
  const variesBy: string[] = [];
  if (colorOption) variesBy.push('https://schema.org/color');
  if (sizeOption) variesBy.push('https://schema.org/size');

  const hasVariantGroup =
    variants.length > 0 && (variants.length > 1 || variesBy.length > 0);

  if (!hasVariantGroup) {
    return {
      '@context': 'https://schema.org',
      '@type': 'Product',
      '@id': `${canonicalUrl}#product`,
      name: product.title,
      description: cleanDescription,
      sku:
        activeVariant?.sku?.trim() ||
        extractShopifyNumericId(activeVariant?.id) ||
        product.handle,
      url: canonicalUrl,
      image: galleryUrls,
      brand: {
        '@type': 'Brand',
        name: 'CRUSH CLOTHING',
      },
      offers: {
        '@type': 'Offer',
        url: canonicalUrl,
        price: price.amount,
        priceCurrency: price.currencyCode || 'USD',
        itemCondition: 'https://schema.org/NewCondition',
        availability: isAvailable
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
        hasMerchantReturnPolicy: returnPolicy,
      },
    };
  }

  const productGroupID =
    extractShopifyNumericId(product.id) || product.handle;

  const hasVariant = variants.map((variant: any) => {
    const selected = Array.isArray(variant.selectedOptions)
      ? variant.selectedOptions
      : [];
    const params = new URLSearchParams();
    let variantColor = '';
    let variantSize = '';

    for (const so of selected) {
      if (!so?.name || !so?.value || so.value === 'Default Title') continue;
      params.set(so.name, so.value);
      if (/colou?r/i.test(so.name)) variantColor = so.value;
      if (/size/i.test(so.name)) variantSize = so.value;
    }

    const query = params.toString();
    const variantUrl = query ? `${canonicalUrl}?${query}` : canonicalUrl;
    const resolvedVariantImg = variantColor
      ? resolveColorImageUrl({
          colorName: variantColor,
          colorOptionName: colorOption?.name,
          variants,
          images: rawImages,
          allColorValues: colorOption?.values || [],
        })
      : null;
    const variantImage =
      resolvedVariantImg || variant?.image?.url || galleryUrls[0] || undefined;
    const variantTitle =
      variant?.title && variant.title !== 'Default Title'
        ? `${product.title} - ${variant.title}`
        : product.title;
    const variantPrice = variant?.price || price;

    return {
      '@type': 'Product',
      '@id': `${variantUrl}#product`,
      name: variantTitle,
      description: cleanDescription,
      sku:
        variant?.sku?.trim() ||
        extractShopifyNumericId(variant?.id) ||
        product.handle,
      url: variantUrl,
      ...(variantImage ? {image: [variantImage]} : {}),
      ...(variantColor ? {color: variantColor} : {}),
      ...(variantSize ? {size: variantSize} : {}),
      brand: {
        '@type': 'Brand',
        name: 'CRUSH CLOTHING',
      },
      offers: {
        '@type': 'Offer',
        url: variantUrl,
        price: variantPrice.amount,
        priceCurrency: variantPrice.currencyCode || price.currencyCode || 'USD',
        itemCondition: 'https://schema.org/NewCondition',
        availability: variant?.availableForSale
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
        hasMerchantReturnPolicy: returnPolicy,
      },
    };
  });

  return {
    '@context': 'https://schema.org',
    '@type': 'ProductGroup',
    '@id': `${canonicalUrl}#product-group`,
    name: product.title,
    description: cleanDescription,
    url: canonicalUrl,
    image: galleryUrls,
    brand: {
      '@type': 'Brand',
      name: 'CRUSH CLOTHING',
    },
    productGroupID,
    ...(variesBy.length > 0 ? {variesBy} : {}),
    hasVariant,
  };
}

function loadDeferredData({context: _context}: Route.LoaderArgs) {
  return {};
}

function getSummaryExcerpt(description?: string | null): string {
  if (!description) return '';
  const cleaned = description
    .replace(/Details\s*&\s*care[\s\S]*/i, '')
    .replace(/Product Measurements[\s\S]*/i, '')
    .trim();
  const text = cleaned || description.trim();
  return text.length > 180 ? `${text.slice(0, 177).trim()}...` : text;
}

export default function ProductPage() {
  const {origin, country, product, related, isLoggedIn, wishlistUserKey} = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const {open, type: asideType} = useAside();
  const [searchParams, setSearchParams] = useSearchParams();

  // All product variants and options from Shopify
  const options = useMemo(() => product?.options || [], [product]);
  const variants = useMemo(() => product?.variants?.nodes || [], [product]);
  const rawImages = useMemo(() => {
    if (product?.images?.nodes?.length) return product.images.nodes;
    if (product?.featuredImage) return [product.featuredImage];
    return [];
  }, [product]);

  // Compute selected options from URL search params (?Color=... or numeric ?variant=...) or fallback
  const selectedOptions = useMemo(() => {
    const current: Record<string, string> = {};
    const requestedVariantParam = searchParams.get('variant')?.trim() || '';
    const matchedUrlVariant = requestedVariantParam
      ? variants.find(
          (v: any) =>
            v?.id === requestedVariantParam ||
            v?.id?.endsWith(`/${requestedVariantParam}`),
        )
      : null;
    const fallbackVariant =
      matchedUrlVariant ||
      product?.selectedOrFirstAvailableVariant ||
      variants[0];

    options.forEach((opt: any) => {
      const optName = String(opt.name || '');
      const fromUrl =
        searchParams.get(optName) ||
        Array.from(searchParams.entries()).find(
          ([k]) =>
            k.toLowerCase() === optName.toLowerCase() ||
            (/colou?r/i.test(optName) && /^colou?r$/i.test(k)),
        )?.[1];
      if (fromUrl && opt.values?.includes(fromUrl)) {
        current[optName] = fromUrl;
      } else {
        const fromVariant = fallbackVariant?.selectedOptions?.find(
          (so: any) => so.name === optName,
        )?.value;
        current[optName] = fromVariant || opt.values?.[0] || '';
      }
    });

    return current;
  }, [options, variants, searchParams, product]);

  const colorOption = useMemo(
    () => options.find((o: any) => /colou?r/i.test(o.name)),
    [options],
  );
  const activeColorValue = colorOption ? selectedOptions[colorOption.name] : '';
  const images = useMemo(
    () => orderGalleryByColor(rawImages, activeColorValue),
    [rawImages, activeColorValue],
  );

  // Find exact matching variant based on currently selected options
  const activeVariant = useMemo(() => {
    const matched = variants.find((v: any) =>
      v.selectedOptions?.every(
        (so: any) => selectedOptions[so.name] === so.value,
      ),
    );
    return matched || product?.selectedOrFirstAvailableVariant || variants[0];
  }, [variants, selectedOptions, product]);

  // Interactive UI states
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  useEffect(() => {
    if (sizeGuideOpen && product?.handle) {
      trackGA4Interaction('size_advisor_opened', {
        product_handle: product.handle,
      });
    }
  }, [sizeGuideOpen, product?.handle]);

  useEffect(() => {
    if (searchParams.get('openSizeAdvisor') === 'true') {
      setSizeGuideOpen(true);
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('openSizeAdvisor');
      setSearchParams(nextParams, {replace: true});
    }
  }, [searchParams, setSearchParams]);
  const [activeSpecsTab, setActiveSpecsTab] = useState<'details' | 'fabric' | 'measurements'>('details');
  const [addedToast, setAddedToast] = useState(false);
  const [sizeError, setSizeError] = useState('');
  const cartFetcher = useFetcher({key: 'size-advisor-cart'});
  const restockFetcher = useFetcher<{success?: string; error?: string}>({
    key: 'restock-notify',
  });
  const [restockEmail, setRestockEmail] = useState('');
  const [restockSubmitted, setRestockSubmitted] = useState(false);
  const [isStickyVisible, setIsStickyVisible] = useState(false);
  const [isZoomModalOpen, setIsZoomModalOpen] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [measureUnit, setMeasureUnit] = useState<'in' | 'cm'>('in');
  const [reviewSummary, setReviewSummary] = useState<{avgRating: string | null; count: number}>({
    avgRating: null,
    count: 0,
  });
  const mainCtaRef = useRef<HTMLDivElement>(null);
  const sizeSelectorRef = useRef<HTMLDivElement>(null);

  const activeWishlistKey = wishlistUserKey || 'guest';

  useEffect(() => {
    if (!product?.handle) {
      setIsWishlisted(false);
      return;
    }
    if (isLoggedIn && wishlistUserKey) {
      mergeGuestWishlistIntoUser(wishlistUserKey);
    }
    const saved = readWishlistHandles(activeWishlistKey);
    setIsWishlisted(saved.includes(product.handle));
  }, [product?.handle, isLoggedIn, wishlistUserKey, activeWishlistKey]);

  // Sync image to variant image when active variant changes & reset gallery on product switch
  useEffect(() => {
    setActiveImageIndex(0);
    setQuantity(1);
    setAddedToast(false);
    setIsZoomModalOpen(false);
    setSizeGuideOpen(false);
  }, [product?.id]);

  useEffect(() => {
    const preferredUrl = activeColorValue
      ? resolveColorImageUrl({
          colorName: activeColorValue,
          colorOptionName: colorOption?.name,
          variants,
          images: rawImages,
          allColorValues: colorOption?.values || [],
        })
      : null;

    if (preferredUrl) {
      const idx = images.findIndex((img: any) => img.url === preferredUrl);
      setActiveImageIndex(idx !== -1 ? idx : 0);
      return;
    }

    if (activeVariant?.image?.url || activeVariant?.image?.id) {
      const idx = images.findIndex(
        (img: any) =>
          (activeVariant.image.id && img.id === activeVariant.image.id) ||
          img.url === activeVariant.image.url,
      );
      if (idx !== -1) {
        setActiveImageIndex(idx);
      }
    }
  }, [
    activeColorValue,
    colorOption,
    variants,
    rawImages,
    activeVariant?.image?.id,
    activeVariant?.image?.url,
    images,
  ]);

  // Intersection observer for sticky quick-add bar (only show after user scrolls past initial hero fold)
  useEffect(() => {
    const el = mainCtaRef.current;
    if (!el) return;

    let ctaOutOfView = false;
    const syncVisibility = () => {
      setIsStickyVisible(ctaOutOfView && window.scrollY > 320);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        ctaOutOfView = !entry.isIntersecting;
        syncVisibility();
      },
      {threshold: 0},
    );

    observer.observe(el);
    window.addEventListener('scroll', syncVisibility, {passive: true});
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', syncVisibility);
    };
  }, []);

  // Update selected option in URL and state
  const handleSelectOption = (name: string, value: string) => {
    if (/size/i.test(name)) setSizeError('');
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('variant');
    nextParams.set(name, value);
    setSearchParams(nextParams, {replace: true, preventScrollReset: true});

    if (isColorOption(name)) {
      const nextGallery = orderGalleryByColor(rawImages, value);
      const preferredUrl = resolveColorImageUrl({
        colorName: value,
        colorOptionName: name,
        variants,
        images: rawImages,
        allColorValues: colorOption?.values || [],
      });
      const idx = preferredUrl
        ? nextGallery.findIndex((img: any) => img.url === preferredUrl)
        : 0;
      setActiveImageIndex(idx !== -1 ? idx : 0);
      return;
    }

    // Check if non-color combination maps to a variant with a unique image
    const potentialSelected = {...selectedOptions, [name]: value};
    const potentialVariant = variants.find((v: any) =>
      v.selectedOptions?.every(
        (so: any) => potentialSelected[so.name] === so.value,
      ),
    );
    if (potentialVariant?.image?.url || potentialVariant?.image?.id) {
      const idx = images.findIndex(
        (img: any) =>
          (potentialVariant.image.id && img.id === potentialVariant.image.id) ||
          img.url === potentialVariant.image.url,
      );
      if (idx !== -1) {
        setActiveImageIndex(idx);
      }
    }
  };

  // Gallery Navigation helpers
  const nextImage = () => {
    if (images.length <= 1) return;
    setActiveImageIndex((prev) => (prev + 1) % images.length);
  };

  // Mobile Touch Swipe Gesture Support
  const touchStartXRef = useRef<number | null>(null);
  const touchEndXRef = useRef<number | null>(null);

  const handleGalleryTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.targetTouches[0].clientX;
  };

  const handleGalleryTouchMove = (e: React.TouchEvent) => {
    touchEndXRef.current = e.targetTouches[0].clientX;
  };

  const handleGalleryTouchEnd = () => {
    if (touchStartXRef.current === null || touchEndXRef.current === null) return;
    const diff = touchStartXRef.current - touchEndXRef.current;
    if (diff > 45) {
      nextImage(); // Swiped left -> next photo
    } else if (diff < -45) {
      prevImage(); // Swiped right -> previous photo
    }
    touchStartXRef.current = null;
    touchEndXRef.current = null;
  };

  const prevImage = () => {
    if (images.length <= 1) return;
    setActiveImageIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const price = useMemo(
    () =>
      activeVariant?.price ||
      product?.priceRange?.minVariantPrice || {
        amount: '0.00',
        currencyCode: 'USD',
      },
    [activeVariant?.price, product?.priceRange?.minVariantPrice],
  );
  const metafieldMap = useMemo(() => {
    const map: Record<string, string> = {};
    const list = Array.isArray((product as any)?.metafields)
      ? (product as any).metafields
      : [];
    for (const mf of list) {
      if (mf?.key && typeof mf?.value === 'string' && mf.value.trim()) {
        map[mf.key] = mf.value.trim();
      }
    }
    return map;
  }, [product]);
  const trustDetails: ProductMetafieldDetails = useMemo(
    () => ({
      modelHeight: metafieldMap.model_height || null,
      modelSize: metafieldMap.model_size || metafieldMap.model_wearing_size || null,
      material: metafieldMap.material || metafieldMap.fabric || null,
      careInstructions: metafieldMap.care_instructions || null,
      fitNotes: metafieldMap.fit_notes || metafieldMap.fit_info || null,
      origin: metafieldMap.origin || metafieldMap.product_origin || null,
      packagingImageUrl: metafieldMap.packaging_image || null,
    }),
    [metafieldMap],
  );
  const productVideos: ProductVideoItem[] = useMemo(() => {
    const items: ProductVideoItem[] = [];
    const mediaNodes = Array.isArray((product as any)?.media?.nodes)
      ? (product as any).media.nodes
      : [];
    for (const node of mediaNodes) {
      if (node?.mediaContentType === 'VIDEO' && Array.isArray(node?.sources) && node.sources[0]?.url) {
        items.push({
          id: node.id || node.sources[0].url,
          url: node.sources[0].url,
          posterUrl: node.previewImage?.url || null,
          mimeType: node.sources[0].mimeType,
          label: 'Product Video',
          caption: product?.title,
        });
      }
    }
    if (metafieldMap.ugc_videos) {
      try {
        const parsed = JSON.parse(metafieldMap.ugc_videos);
        if (Array.isArray(parsed)) {
          parsed.forEach((entry: any, idx: number) => {
            const url = typeof entry === 'string' ? entry : entry?.url;
            if (typeof url === 'string' && /^https?:\/\//i.test(url)) {
              items.push({
                id: `ugc-${idx}`,
                url,
                posterUrl: typeof entry === 'object' ? entry?.posterUrl || null : null,
                caption: typeof entry === 'object' ? entry?.caption : undefined,
                label: 'Customer / Creator Try-On',
              });
            }
          });
        }
      } catch {
        metafieldMap.ugc_videos
          .split(/\r?\n|,/)
          .map((s) => s.trim())
          .filter((s) => /^https?:\/\//i.test(s))
          .forEach((url, idx) => {
            items.push({
              id: `ugc-line-${idx}`,
              url,
              label: 'Customer / Creator Try-On',
            });
          });
      }
    }
    return items;
  }, [product, metafieldMap.ugc_videos]);
  const installmentPrice = {
    amount: (parseFloat(price.amount || '0') / 4).toFixed(2),
    currencyCode: price.currencyCode || 'USD',
  };
  const resolvedCategory = resolveProductCategory(product);
  const summaryExcerpt = getSummaryExcerpt(product?.description);
  const compareAtPrice = activeVariant?.compareAtPrice;
  const isAvailable = Boolean(activeVariant?.availableForSale);
  const lastTrackedProductRef = useRef<string | null>(null);

  useEffect(() => {
    if (!product?.id || lastTrackedProductRef.current === product.id) return;
    lastTrackedProductRef.current = product.id;
    trackTikTokViewContent({
      contentId: activeVariant?.id || product.id,
      contentName: product.title,
      contentCategory: resolvedCategory?.title || product.productType || 'Apparel',
      price: price.amount,
      currency: price.currencyCode,
    });
    trackMetaViewContent({
      contentId: activeVariant?.id || product.id,
      contentName: product.title,
      category: resolvedCategory?.title || product.productType || 'Apparel',
      value: Number(price.amount ?? 0),
      currency: price.currencyCode,
    });
  }, [
    product?.id,
    product?.title,
    product?.productType,
    activeVariant?.id,
    resolvedCategory?.title,
    price.amount,
    price.currencyCode,
  ]);

  const sizeOption = useMemo(
    () => options.find((o: any) => /size/i.test(o.name)),
    [options],
  );

  const handleAddToCart = (e?: React.MouseEvent<HTMLButtonElement>) => {
    if (sizeOption && !selectedOptions[sizeOption.name]) {
      e?.preventDefault();
      setSizeError('Select a size');
      sizeSelectorRef.current?.scrollIntoView({behavior: 'smooth', block: 'center'});
      return;
    }
    if (!activeVariant?.id || !isAvailable) {
      e?.preventDefault();
      if (!activeVariant?.id) setSizeError('Select a size');
      return;
    }
    setSizeError('');
    open('cart');
    setAddedToast(true);
    setTimeout(() => setAddedToast(false), 3000);
  };

  const handleToggleWishlist = () => {
    if (!product?.handle) return;

    const {saved} = toggleWishlistHandle(activeWishlistKey, product.handle);
    setIsWishlisted(saved);
    if (saved) {
      trackTikTokAddToWishlist({
        contentId: activeVariant?.id || product?.id,
        contentName: product?.title || 'Atelier Piece',
        price: price.amount,
        numItems: quantity,
        currency: price.currencyCode,
      });
    }
  };

  // Check if option is a color option
  const isColorOption = (optName: string) =>
    /colou?r/i.test(optName);

  // Check if option is a size option
  const isSizeOption = (optName: string) =>
    /size/i.test(optName);

  // Filter out single "Title: Default Title" option
  const meaningfulOptions = options.filter(
    (opt: any) =>
      !(opt.name.toLowerCase() === 'title' && opt.values?.[0] === 'Default Title'),
  );

  const productStructuredData = useMemo(
    () =>
      buildProductStructuredData({
        origin,
        country,
        product,
        variants,
        meaningfulOptions,
        rawImages,
        images,
        activeVariant,
        price,
        isAvailable,
      }),
    [
      origin,
      country,
      product,
      variants,
      meaningfulOptions,
      rawImages,
      images,
      activeVariant,
      price,
      isAvailable,
    ],
  );

  return (
    <div className="crush-pdp bg-white text-neutral-900 min-h-screen py-3 sm:py-10">
      {/* Structured Data for SEO: ProductGroup / Product Variants + BreadcrumbList */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            productStructuredData,
            {
              '@context': 'https://schema.org',
              '@type': 'BreadcrumbList',
              itemListElement: [
                {
                  '@type': 'ListItem',
                  position: 1,
                  name: 'Atelier Home',
                  item: `${origin}/`,
                },
                {
                  '@type': 'ListItem',
                  position: 2,
                  name: resolvedCategory?.title || product.productType || 'Collections',
                  item: `${origin}${resolvedCategory ? `/collections/${resolvedCategory.id}` : '/collections/all'}`,
                },
                {
                  '@type': 'ListItem',
                  position: 3,
                  name: product.title,
                  item: `${origin}/products/${product.handle}`,
                },
              ],
            },
          ]),
        }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Editorial Breadcrumb Navigation */}
        <nav
          aria-label="Breadcrumb"
          className="mb-3 sm:mb-8 font-display text-[10px] sm:text-[11px] tracking-[0.18em] uppercase text-neutral-400 flex flex-wrap items-center gap-2 border-b border-neutral-100 pb-2 sm:pb-3"
        >
          <Link to="/" className="hover:text-black no-underline transition-colors">
            Atelier Home
          </Link>
          <span className="text-neutral-300">/</span>
          <Link
            to={resolvedCategory ? `/collections/${resolvedCategory.id}` : '/collections/all'}
            className="hover:text-black no-underline transition-colors"
          >
            {resolvedCategory?.title || product.productType || 'All Collections'}
          </Link>
          <span className="text-neutral-300">/</span>
          <span className="text-neutral-900 font-semibold truncate max-w-xs sm:max-w-md">
            {product.title}
          </span>
        </nav>

        {/* ========================================================
            TOP SECTION: BALANCED 2-COLUMN HERO & PURCHASING CONSOLE
            Height is balanced between left and right columns!
           ======================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-8 lg:gap-12 xl:gap-16 items-start">
          
          {/* ========================================================
              LEFT COLUMN: CURATED EDITORIAL GALLERY & DETAIL GRID
             ======================================================== */}
          <div className="lg:col-span-7 space-y-2.5 sm:space-y-4">
            {/* Main Stage Viewport with Next/Prev Arrows */}
            <div className="relative aspect-[4/5] max-h-[52vh] sm:max-h-[60vh] lg:aspect-[3/4] lg:max-h-none w-full overflow-hidden rounded-2xl bg-neutral-100 border border-neutral-100 shadow-sm group select-none touch-pan-y" onTouchStart={handleGalleryTouchStart} onTouchMove={handleGalleryTouchMove} onTouchEnd={handleGalleryTouchEnd}>
              {images[activeImageIndex] ? (
                <button
                  type="button"
                  className="w-full h-full text-left p-0 border-0 bg-transparent cursor-zoom-in block"
                  onClick={() => setIsZoomModalOpen(true)}
                  aria-label="Zoom product image"
                >
                  <img
                    src={optimizeImageUrl(images[activeImageIndex].url, 720)}
                    alt={images[activeImageIndex].altText || product.title}
                    width={720}
                    height={960}
                    className="w-full h-full object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                    loading="eager"
                    fetchPriority="high"
                  />
                </button>
              ) : (
                <div className="w-full h-full flex items-center justify-center font-display text-xs text-neutral-400 uppercase tracking-widest">
                  Atelier Visual Preview
                </div>
              )}

              {/* Top Left: Atelier Eyebrow Pill */}
              <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-neutral-200/60 shadow-xs pointer-events-none">
                <span className="font-display text-[9px] sm:text-[10px] font-semibold tracking-[0.22em] uppercase text-neutral-900">
                  {resolvedCategory?.shortTitle || product.productType || 'CRUSH ATELIER'}
                </span>
              </div>

              {/* Top Right: Image Counter Badge */}
              {images.length > 1 && (
                <div className="absolute top-4 right-4 bg-neutral-900/90 text-white backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-display font-medium tracking-[0.2em] uppercase shadow-xs pointer-events-none">
                  {String(activeImageIndex + 1).padStart(2, '0')} / {String(images.length).padStart(2, '0')}
                </div>
              )}

              {/* Discreet Next / Prev Arrows */}
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      prevImage();
                    }}
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-neutral-900 hover:text-white text-neutral-900 border border-neutral-200/80 flex items-center justify-center transition-all duration-200 cursor-pointer shadow-md opacity-85 group-hover:opacity-100"
                    aria-label="Previous angle"
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      nextImage();
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-neutral-900 hover:text-white text-neutral-900 border border-neutral-200/80 flex items-center justify-center transition-all duration-200 cursor-pointer shadow-md opacity-85 group-hover:opacity-100"
                    aria-label="Next angle"
                  >
                    →
                  </button>
                </>
              )}

              {/* Bottom Right: Zoom Inspect Button */}
              <button
                type="button"
                onClick={() => setIsZoomModalOpen(true)}
                className="absolute bottom-4 right-4 bg-white/90 hover:bg-neutral-900 hover:text-white text-neutral-900 backdrop-blur-md px-4 py-2 rounded-full border border-neutral-200 transition-all duration-200 shadow-md cursor-pointer flex items-center gap-2 group/zoom"
                aria-label="Zoom in high resolution"
              >
                <span className="text-[11px] text-amber-600 group-hover/zoom:rotate-45 transition-transform">✦</span>
                <span className="font-display text-[10px] font-semibold tracking-[0.18em] uppercase">
                  Inspect Fabric
                </span>
              </button>
            </div>

            {/* Mobile Swipe Dot Indicators */}
            {images.length > 1 && (
              <div
                className="flex lg:hidden items-center justify-center gap-2 pt-1"
                aria-label="Gallery slide indicators"
              >
                {images.map((img: any, idx: number) => (
                  <button
                    key={img.id || img.url || `slide-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIndex(idx)}
                    aria-label={`View slide ${idx + 1}`}
                    className={`h-2 rounded-full transition-all border-0 p-0 cursor-pointer ${
                      activeImageIndex === idx
                        ? 'w-6 bg-[#1C1917]'
                        : 'w-2 bg-neutral-300 hover:bg-neutral-500'
                    }`}
                  />
                ))}
              </div>
            )}

            {/* Editorial Thumbnail Strip (Desktop) */}
            {images.length > 1 && (
              <div className="hidden lg:block space-y-1.5">
                <div className="flex items-center justify-between text-[10px] font-display uppercase tracking-widest text-neutral-400 px-1">
                  <span>Product Photos ({images.length})</span>
                  <button
                    type="button"
                    onClick={() => setIsZoomModalOpen(true)}
                    className="underline underline-offset-2 text-neutral-900 hover:text-black cursor-pointer font-bold"
                  >
                    Zoom Photos ↗
                  </button>
                </div>
                <div
                  className="flex gap-2.5 overflow-x-auto pb-2 scrollbar-none"
                  role="region"
                  aria-label="Product angle thumbnails"
                >
                  {images.map((img: any, idx: number) => {
                    const isActive = activeImageIndex === idx;
                    return (
                      <button
                        key={img.id || img.url || idx}
                        type="button"
                        onClick={() => setActiveImageIndex(idx)}
                        className={`group relative shrink-0 w-16 sm:w-20 aspect-[3/4] overflow-hidden rounded-xl border transition-all duration-200 cursor-pointer bg-neutral-100 ${
                          isActive
                            ? 'border-2 border-neutral-900 shadow-md ring-2 ring-black/10 scale-[1.02]'
                            : 'border-neutral-200/80 opacity-70 hover:opacity-100 hover:border-neutral-400'
                        }`}
                        aria-label={`View photo angle ${idx + 1}`}
                      >
                        <img
                          src={optimizeImageUrl(img.url, 180)}
                          alt={img.altText || `Angle ${idx + 1}`}
                          width={180}
                          height={240}
                          className="w-full h-full object-cover object-top"
                          loading="lazy"
                          decoding="async"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Curated 2-Up Detail Shots Duo (Desktop only so mobile stays purchase-focused) */}
            {images.length >= 3 && (
              <div className="hidden lg:grid grid-cols-2 gap-3.5 pt-2">
                <button
                  type="button"
                  className="group relative aspect-[3/4] overflow-hidden rounded-2xl border border-neutral-100 bg-neutral-50 cursor-pointer shadow-xs text-left p-0"
                  onClick={() => {
                    setActiveImageIndex(1);
                    setIsZoomModalOpen(true);
                  }}
                  aria-label="View Detail Perspective"
                >
                  <img
                    src={optimizeImageUrl(images[1].url, 560)}
                    alt={`${product.title} detail view`}
                    width={560}
                    height={747}
                    className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                    decoding="async"
                  />
                  <div className="absolute bottom-3 left-3 right-3 bg-white/90 backdrop-blur-md py-1.5 px-3 rounded-full border border-neutral-200/60 text-center shadow-xs">
                    <span className="font-display text-[9px] uppercase tracking-wider text-neutral-900 font-bold">
                      Detail Perspective
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  className="group relative aspect-[3/4] overflow-hidden rounded-2xl border border-neutral-100 bg-neutral-50 cursor-pointer shadow-xs text-left p-0"
                  onClick={() => {
                    setActiveImageIndex(2);
                    setIsZoomModalOpen(true);
                  }}
                  aria-label="View Silhouette & Fit Angle"
                >
                  <img
                    src={optimizeImageUrl(images[2].url, 560)}
                    alt={`${product.title} silhouette view`}
                    width={560}
                    height={747}
                    className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                    decoding="async"
                  />
                  <div className="absolute bottom-3 left-3 right-3 bg-white/90 backdrop-blur-md py-1.5 px-3 rounded-full border border-neutral-200/60 text-center shadow-xs">
                    <span className="font-display text-[9px] uppercase tracking-wider text-neutral-900 font-bold">
                      Silhouette &amp; Fit
                    </span>
                  </div>
                </button>
              </div>
            )}

            {/* Atelier Key Highlights Strip (Desktop) */}
            <div className="hidden lg:grid grid-cols-3 gap-2 sm:gap-3.5 pt-1">
              <div className="p-2.5 sm:p-3.5 bg-[#FAF8F5] rounded-2xl border border-[#E7E0D6] text-center">
                <span className="font-display text-[9px] sm:text-[10px] font-bold tracking-[0.1em] sm:tracking-[0.16em] uppercase text-[#1C1917] block">
                  {resolvedCategory?.shortTitle || 'Atelier Edit'}
                </span>
                <span className="font-body text-[10px] text-[#78716C] mt-0.5 block">
                  Curated silhouette
                </span>
              </div>
              <div className="p-2.5 sm:p-3.5 bg-[#FAF8F5] rounded-2xl border border-[#E7E0D6] text-center">
                <span className="font-display text-[9px] sm:text-[10px] font-bold tracking-[0.1em] sm:tracking-[0.16em] uppercase text-[#1C1917] block">
                  {variants.length} Variant{variants.length === 1 ? '' : 's'}
                </span>
                <span className="font-body text-[10px] text-[#78716C] mt-0.5 block">
                  Live store availability
                </span>
              </div>
              <div className="p-2.5 sm:p-3.5 bg-[#FAF8F5] rounded-2xl border border-[#E7E0D6] text-center">
                <span className="font-display text-[9px] sm:text-[10px] font-bold tracking-[0.1em] sm:tracking-[0.16em] uppercase text-[#1C1917] block">
                  7-Day Returns
                </span>
                <span className="font-body text-[10px] text-[#78716C] mt-0.5 block">
                  Damage / size or replace
                </span>
              </div>
            </div>
          </div>

          {/* ========================================================
              RIGHT COLUMN: PURCHASING CONSOLE (Sleek, focused & perfectly balanced!)
             ======================================================== */}
          <div className="lg:col-span-5 lg:sticky lg:top-28 h-fit space-y-4 sm:space-y-6">
            
            {/* Header: Eyebrow, Title, Reviews, Price */}
            <div className="border-b border-neutral-100 pb-4 sm:pb-6 space-y-2 sm:space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-display text-[10px] font-semibold tracking-[0.25em] uppercase text-neutral-400">
                  CRUSH ATELIER · {country === 'GB' ? 'UK' : country === 'CA' ? 'CA' : 'US'}
                </span>
                <span
                  className={`font-display text-[10px] tracking-widest uppercase px-3 py-1 rounded-full border ${
                    isAvailable
                      ? 'text-emerald-800 bg-emerald-50 border-emerald-200 font-semibold'
                      : 'text-neutral-500 bg-neutral-100 border-neutral-200'
                  }`}
                >
                  {isAvailable ? '● In Stock' : '✕ Out of Stock'}
                </span>
              </div>

              {/* Title: Classic High-Fashion Serif */}
              <h1 className="font-serif font-normal text-2xl sm:text-4xl lg:text-[42px] tracking-tight text-neutral-900 m-0 leading-[1.12]">
                {product.title}
              </h1>

              {/* Rating & Social Proof (synced dynamically with authentic reviews; hide empty 0-star outlines) */}
              <div className="flex flex-wrap items-center gap-3 pt-0.5">
                {reviewSummary.count > 0 && reviewSummary.avgRating ? (
                  <a
                    href="#atelier-reviews"
                    className="inline-flex items-center gap-2 no-underline hover:underline text-neutral-600"
                  >
                    <span className="flex text-amber-500 text-xs tracking-tight">
                      ★★★★★
                    </span>
                    <span className="font-display text-[11px] font-medium tracking-wider">
                      {`${reviewSummary.avgRating} (${reviewSummary.count} ${reviewSummary.count === 1 ? 'Review' : 'Reviews'})`}
                    </span>
                  </a>
                ) : (
                  <a
                    href="#atelier-specifications"
                    className="inline-flex items-center gap-2 no-underline text-neutral-600 hover:text-neutral-900"
                  >
                    <span className="font-display text-[11px] text-neutral-500 underline underline-offset-4">
                      Product Details &amp; Measurements ↓
                    </span>
                  </a>
                )}
              </div>

              {/* Price & Installments Row */}
              <div className="pt-2">
                <div className="flex items-baseline gap-3">
                  <span className="font-body text-3xl font-bold text-neutral-900">
                    <Money data={price} />
                  </span>
                  {compareAtPrice && (
                    <span className="font-body text-lg text-neutral-400 line-through">
                      <Money data={compareAtPrice} />
                    </span>
                  )}
                  <span className="font-display text-[10px] tracking-widest text-emerald-800 font-semibold uppercase bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                    Shipping at checkout
                  </span>
                </div>

                <div className="font-body text-xs text-neutral-500 mt-2 m-0 flex flex-wrap items-center gap-1.5">
                  <span>or 4 interest-free payments of</span>
                  <span className="font-semibold text-neutral-800">
                    <Money data={installmentPrice} />
                  </span>
                  <span>with</span>
                  <span className="font-display font-bold uppercase tracking-wider text-neutral-900 underline underline-offset-2">
                    Shop Pay
                  </span>
                  <span>/</span>
                  <span className="font-display font-bold uppercase tracking-wider text-neutral-900 underline underline-offset-2">
                    Afterpay
                  </span>
                </div>
              </div>
            </div>

            {/* Dynamic Options Selectors */}
            {meaningfulOptions.map((opt: any) => {
              const optName = opt.name;
              const currentValue = selectedOptions[optName];

              // COLOR SELECTOR: Matching User's Screenshot 1 (Selected Color · Brown + portrait cards)
              if (isColorOption(optName)) {
                return (
                  <div key={opt.id || optName} className="space-y-3">
                    <div className="flex items-center justify-between">
                      {/* Exact layout as user image 1: Selected Color · Brown */}
                      <div className="flex items-center gap-2">
                        <span className="font-display text-sm tracking-wide text-neutral-600">
                          Selected Color
                        </span>
                        <span className="text-neutral-400 font-bold text-xs">·</span>
                        <span className="font-display text-sm font-bold tracking-wide text-neutral-900 capitalize">
                          {currentValue}
                        </span>
                      </div>
                      <span className="font-display text-[10px] tracking-widest uppercase text-neutral-400">
                        {opt.values.length} Shades
                      </span>
                    </div>

                    <div
                      className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-none"
                      role="radiogroup"
                      aria-label={`${optName} visual swatches`}
                    >
                      {opt.values.map((val: string) => {
                        const isSelected = currentValue === val;
                        const swatchImgUrl =
                          resolveColorImageUrl({
                            colorName: val,
                            colorOptionName: optName,
                            variants,
                            images: rawImages,
                            allColorValues: opt.values || [],
                          }) || undefined;
                        const hex = resolveColorHex(val);
                        const isDarkSwatch =
                          /^#(1|2|3|4|5|6|0|72|80|0A|14|17|1B|1E|09|4A|4E|5C|8B|B7|BE|A3|6D)/i.test(
                            hex,
                          );

                        return (
                          <button
                            key={val}
                            type="button"
                            onClick={() => handleSelectOption(optName, val)}
                            className={`group relative shrink-0 w-16 sm:w-20 aspect-[3/4] rounded-lg overflow-hidden transition-all duration-200 cursor-pointer p-0.5 bg-white ${
                              isSelected
                                ? 'border-2 border-black shadow-md ring-1 ring-black'
                                : 'border border-neutral-200 hover:border-neutral-500 opacity-85 hover:opacity-100 hover:scale-[1.02]'
                            }`}
                            aria-checked={isSelected}
                            aria-label={`Select color ${val}`}
                            role="radio"
                          >
                            {swatchImgUrl ? (
                              <img
                                src={optimizeImageUrl(swatchImgUrl, 160)}
                                alt={val}
                                width={64}
                                height={80}
                                className="w-full h-full object-cover object-top rounded-md bg-[#F5F1EB]"
                                loading="lazy"
                                decoding="async"
                              />
                            ) : (
                              <div
                                className={`w-full h-full flex items-center justify-center font-display text-[9px] font-semibold uppercase tracking-wider text-center px-1 leading-tight rounded-md ${
                                  isDarkSwatch ? 'text-white' : 'text-neutral-900'
                                }`}
                                style={{backgroundColor: hex}}
                              >
                                {val}
                              </div>
                            )}

                            {isSelected && (
                              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-neutral-900 border border-white" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              }

              // SIZE SELECTOR: Modern rounded tiles with Smart Size Advisor trigger
              if (isSizeOption(optName)) {
                return (
                  <div ref={sizeSelectorRef} key={opt.id || optName} className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-display text-xs font-semibold tracking-wide uppercase text-neutral-800">
                        Select {optName}:{' '}
                        <span className="font-bold text-neutral-900">
                          {currentValue}
                        </span>
                      </span>

                      {/* Smart Size Advisor button */}
                      <button
                        type="button"
                        onClick={() => setSizeGuideOpen(true)}
                        className="flex items-center gap-1.5 font-display text-xs tracking-wider uppercase text-neutral-900 hover:text-black underline underline-offset-4 cursor-pointer group"
                      >
                        <span className="text-[11px] text-emerald-700">✦</span>
                        <span className="font-bold">Find Your Fit (Size Advisor)</span>
                      </button>
                    </div>

                    {sizeError && /size/i.test(optName) && (
                      <p
                        role="alert"
                        className="text-xs font-semibold !text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-1.5 m-0"
                      >
                        {sizeError}
                      </p>
                    )}

                    <div
                      className="grid grid-cols-3 sm:grid-cols-6 gap-2"
                      role="radiogroup"
                      aria-label={`${optName} choices`}
                    >
                      {opt.values.map((sizeVal: string) => {
                        const isSelected = currentValue === sizeVal;
                        const comboVariant = variants.find((v: any) =>
                          v.selectedOptions?.every((so: any) => {
                            if (so.name === optName) return so.value === sizeVal;
                            return so.value === selectedOptions[so.name];
                          }),
                        );
                        const isSizeAvailable = comboVariant
                          ? comboVariant.availableForSale
                          : true;

                        return (
                          <button
                            key={sizeVal}
                            type="button"
                            onClick={() => handleSelectOption(optName, sizeVal)}
                            className={`py-3.5 rounded-xl text-center font-display text-xs font-bold tracking-wider uppercase transition-all duration-200 cursor-pointer relative ${
                              isSelected
                                ? 'bg-neutral-900 text-white shadow-md'
                                : isSizeAvailable ? 'border border-neutral-200 bg-white text-neutral-800 hover:border-neutral-900 hover:bg-neutral-900 hover:text-white hover:shadow-sm active:scale-95'
                                : 'border border-neutral-200 bg-neutral-100 text-neutral-400 cursor-not-allowed opacity-60'
                            }`}
                            aria-checked={isSelected}
                            role="radio"
                          >
                            <span>{sizeVal}</span>
                            {!isSizeAvailable && (
                              <span className="sr-only"> (Sold Out)</span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between text-[11px] font-body text-neutral-500 px-0.5">
                      <span>✦ True to size · Compare garment dimensions</span>
                      <a
                        href="#atelier-specifications"
                        className="font-display uppercase text-[10px] text-neutral-800 underline underline-offset-2 hover:text-black"
                      >
                        Garment Dimensions ↓
                      </a>
                    </div>
                  </div>
                );
              }

              // Generic Option Selector
              return (
                <div key={opt.id || optName} className="space-y-2">
                  <span className="font-display text-xs font-semibold tracking-wide uppercase text-neutral-800 block">
                    {optName}: <span className="font-bold">{currentValue}</span>
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {opt.values.map((val: string) => {
                      const isSelected = currentValue === val;
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() => handleSelectOption(optName, val)}
                          className={`px-4 py-2.5 rounded-xl border text-xs font-display uppercase tracking-wider transition-all duration-200 ${
                            isSelected
                              ? 'bg-neutral-900 text-white font-bold'
                              : 'border-neutral-200 bg-white text-neutral-800 hover:border-black'
                          }`}
                        >
                          {val}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {/* Quantity Stepper & Add to Bag Block */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="flex items-center border border-neutral-200 rounded-full bg-white h-14 px-0.5 sm:px-1 shadow-xs shrink-0">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-8 h-10 sm:w-10 rounded-full flex items-center justify-center font-display text-lg hover:bg-neutral-900 hover:text-white transition-all duration-200 cursor-pointer text-neutral-700 active:scale-95"
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>
                  <input
                    id="product-quantity"
                    type="number"
                    min="1"
                    max="10"
                    value={quantity}
                    readOnly
                    className="w-6 sm:w-10 text-center font-body text-xs sm:text-sm font-bold border-none outline-none bg-transparent text-neutral-900"
                  />
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                    className="w-8 h-10 sm:w-10 rounded-full flex items-center justify-center font-display text-lg hover:bg-neutral-900 hover:text-white transition-all duration-200 cursor-pointer text-neutral-700 active:scale-95"
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>

                <div ref={mainCtaRef} className="flex-1 min-w-0">
                  {activeVariant?.id ? (
                    <AddToCartButton
                      disabled={!isAvailable}
                      onClick={handleAddToCart}
                      lines={[
                        {
                          merchandiseId: activeVariant.id,
                          quantity,
                          selectedVariant: activeVariant,
                        },
                      ]}
                    >
                      <span className="w-full h-14 px-3 sm:px-5 rounded-full bg-neutral-900 group-hover:bg-neutral-800 text-white text-[11px] sm:text-sm font-bold tracking-[0.08em] sm:tracking-widest uppercase whitespace-nowrap shadow-md group-hover:shadow-xl transition-all duration-200 flex items-center justify-center gap-1.5 sm:gap-3 active:scale-[0.98] cursor-pointer">
                        {isAvailable ? (
                          <>
                            <svg
                              width="16"
                              height="16"
                              className="w-4 h-4 shrink-0 hidden sm:inline-block"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              viewBox="0 0 24 24"
                              style={{width: 16, height: 16}}
                            >
                              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25c-.669 0-1.189-.578-1.119-1.243l1.263-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007zM8.625 10.5a.375.375 0 11-.75 0 .375.375 0 01.75 0zm7.5 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                            </svg>
                            <span>Add To Bag</span>
                            <span>•</span>
                            <Money data={price} />
                          </>
                        ) : (
                          'Sold Out'
                        )}
                      </span>
                    </AddToCartButton>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="w-full h-14 rounded-full bg-neutral-200 text-neutral-400 text-xs sm:text-sm font-semibold tracking-widest uppercase cursor-not-allowed"
                    >
                      Unavailable
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleToggleWishlist}
                  aria-pressed={isWishlisted}
                  aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                  title={isWishlisted ? 'Saved to Wishlist' : 'Save to Wishlist'}
                  className={`w-12 h-14 sm:w-14 sm:h-14 rounded-full border flex items-center justify-center shrink-0 cursor-pointer transition-all duration-200 ${
                    isWishlisted
                      ? 'bg-[#141210] border-[#141210] text-white shadow-md'
                      : 'bg-white border-neutral-200 hover:border-neutral-900 text-neutral-800 shadow-xs'
                  }`}
                >
                  <svg
                    width="20"
                    height="20"
                    className="w-5 h-5"
                    fill={isWishlisted ? 'currentColor' : 'none'}
                    stroke="currentColor"
                    strokeWidth="1.8"
                    viewBox="0 0 24 24"
                    style={{width: 20, height: 20}}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"
                    />
                  </svg>
                </button>
              </div>

              <FirstOrderOffer />

              <DeliveryConfidence
                productHandle={product.handle}
                fulfillmentNote={metafieldMap.fulfillment_note || null}
              />

              <ReturnConfidence
                productHandle={product.handle}
                customReturnNote={metafieldMap.return_note || null}
              />

              <ProductTrustDetails details={trustDetails} />

              <BestiePassNotice variant="pdp" />

              {/* Back-in-Stock Alert Form when Selected Size/Color is Sold Out */}
              {!isAvailable && (
                <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E7E0D6] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-[10px] font-bold uppercase tracking-[0.2em] text-[#1C1917]">
                      Notify Me When Restocked
                    </span>
                    <span className="font-display text-[10px] uppercase tracking-wider text-[#78716C]">
                      {activeVariant?.title || 'Selected Size'}
                    </span>
                  </div>
                  {restockSubmitted || restockFetcher.data?.success ? (
                    <p className="font-body text-xs text-emerald-800 m-0">
                      ✓ You&apos;re on the priority restock list. We&apos;ll email you as soon as this size returns.
                    </p>
                  ) : (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const trimmed = restockEmail.trim();
                        if (!trimmed || !trimmed.includes('@')) return;
                        void identifyTikTokUser({
                          email: trimmed,
                          externalId: trimmed,
                        });
                        void restockFetcher.submit(
                          {intent: 'newsletter_subscribe', email: trimmed},
                          {method: 'POST', action: '/account'},
                        );
                        setRestockSubmitted(true);
                        setRestockEmail('');
                      }}
                      className="flex items-center gap-2"
                    >
                      <input
                        type="email"
                        required
                        value={restockEmail}
                        onChange={(e) => setRestockEmail(e.target.value)}
                        placeholder="Enter your email for restock alert..."
                        className="flex-1 min-w-0 px-3.5 py-2.5 rounded-full bg-white border border-[#E7E0D6] font-body text-xs text-[#1C1917] outline-none focus:border-[#1C1917]"
                      />
                      <button
                        type="submit"
                        disabled={restockFetcher.state !== 'idle'}
                        className="shrink-0 px-4 py-2.5 rounded-full bg-[#1C1917] hover:bg-neutral-800 text-white font-display text-[10px] font-semibold uppercase tracking-wider cursor-pointer border-0"
                      >
                        {restockFetcher.state !== 'idle' ? '...' : 'Notify Me'}
                      </button>
                    </form>
                  )}
                </div>
              )}

              {addedToast && (
                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-300 text-emerald-900 font-display text-xs tracking-wider uppercase text-center animate-pulse shadow-sm">
                  ✓ Added {quantity} item{quantity > 1 ? 's' : ''} to your Atelier Bag
                </div>
              )}

              {/* Shop Pay 4-Installments Callout */}
              <div className="px-3.5 py-2.5 rounded-xl bg-[var(--color-ivory)] border border-[var(--color-stone)] flex items-center justify-between gap-2 text-[11px] sm:text-xs font-body text-[var(--color-ink)]">
                <span className="leading-snug">
                  Pay in 4 interest-free installments of{' '}
                  <strong className="font-semibold">
                    <Money data={installmentPrice} />
                  </strong>
                </span>
                <span className="px-2 py-0.5 rounded bg-[#5A31F4] !text-white font-display text-[10px] font-bold tracking-wide shrink-0">
                  Shop Pay
                </span>
              </div>
            </div>

            {/* Minimalist SVG Luxury Reassurance Trio */}
            <div className="py-4 px-5 bg-neutral-50 rounded-2xl border border-neutral-100 space-y-2.5 font-display text-[11px] tracking-wide text-neutral-700">
              <div className="flex items-center gap-3">
                <svg width="16" height="16" className="w-4 h-4 text-neutral-900 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24" style={{width: 16, height: 16}}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.25V3.75m0 0A1.125 1.125 0 0013.125 2.625h-7.5A1.125 1.125 0 004.5 3.75v10.5m9.75-6.75h3.75" />
                </svg>
                <span>Tracked Shipping (7–10 Business Days) · Calculated at checkout</span>
              </div>
              <div className="flex items-center gap-3">
                <svg width="16" height="16" className="w-4 h-4 text-neutral-900 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24" style={{width: 16, height: 16}}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                </svg>
                <span>7-Day Policy · Return (Damage/Size) or Replacement</span>
              </div>
              <div className="flex items-center gap-3">
                <svg width="16" height="16" className="w-4 h-4 text-neutral-900 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24" style={{width: 16, height: 16}}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                </svg>
                <span>Secure Encrypted Checkout · Apple Pay, Shop Pay &amp; Cards</span>
              </div>
            </div>

            {/* Concise Live Product Overview & Direct Specs Anchor */}
            <div className="p-4 bg-[#FAF8F5] rounded-2xl border border-[#E7E0D6] space-y-2">
              <p className="font-body text-sm text-neutral-800 leading-relaxed m-0">
                {summaryExcerpt ||
                  `Designed with modern architectural lines and effortless comfort. View full garment details and dimensions below.`}
              </p>
              <div className="flex items-center justify-between pt-2 border-t border-[#E7E0D6] text-xs">
                <span className="font-display uppercase text-[10px] text-neutral-500">
                  {resolvedCategory?.title || product.productType || 'Crush Atelier'}
                </span>
                <a
                  href="#atelier-specifications"
                  className="font-display uppercase text-[10px] font-bold tracking-wider text-neutral-900 hover:underline underline-offset-4"
                >
                  Full Details &amp; Measurements ↓
                </a>
              </div>
            </div>

          </div>
        </div>

        {/* ========================================================
            FULL-WIDTH ATELIER SPECIFICATIONS & MEASUREMENTS HUB
            Spans across the whole page to eliminate any empty space!
           ======================================================== */}
        <section
          id="atelier-specifications"
          className="mt-16 sm:mt-24 pt-12 border-t border-neutral-100 scroll-mt-20"
        >
          {/* Section Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="font-display text-[10px] font-bold tracking-[0.28em] uppercase text-neutral-400 block mb-1">
                Product Details &amp; Measurements
              </span>
              <h2 className="font-serif font-normal text-3xl sm:text-4xl text-neutral-900 m-0">
                Specifications &amp; Fit
              </h2>
            </div>

            {/* Tab switchers */}
            <div className="flex rounded-full border border-neutral-200 bg-neutral-100 p-1 shrink-0 max-w-full overflow-x-auto scrollbar-none">
              <button
                type="button"
                onClick={() => setActiveSpecsTab('details')}
                className={`px-4 py-1.5 rounded-full text-xs font-display uppercase tracking-wider cursor-pointer transition-all ${
                  activeSpecsTab === 'details'
                    ? 'bg-neutral-900 text-white font-bold shadow-xs'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                Details &amp; Specs
              </button>
              <button
                type="button"
                onClick={() => setActiveSpecsTab('fabric')}
                className={`px-4 py-1.5 rounded-full text-xs font-display uppercase tracking-wider cursor-pointer transition-all shrink-0 ${
                  activeSpecsTab === 'fabric'
                    ? 'bg-neutral-900 text-white font-bold shadow-xs'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                Shipping &amp; Care
              </button>
              <button
                type="button"
                onClick={() => setActiveSpecsTab('measurements')}
                className={`px-4 py-1.5 rounded-full text-xs font-display uppercase tracking-wider cursor-pointer transition-all shrink-0 ${
                  activeSpecsTab === 'measurements'
                    ? 'bg-neutral-900 text-white font-bold shadow-xs'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                Sizes &amp; Variants
              </button>
            </div>
          </div>

          {/* TAB 1: LIVE PRODUCT DETAILS & SHOPIFY DESCRIPTION */}
          {activeSpecsTab === 'details' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-8 p-6 sm:p-8 bg-[#FAF8F5] rounded-2xl border border-[#E7E0D6] shadow-xs">
                <span className="font-display text-[10px] font-bold tracking-[0.22em] uppercase text-[#78716C] block mb-3">
                  Garment Details &amp; Product Notes
                </span>
                {product.descriptionHtml ? (
                  <div
                    className="crush-product-content"
                    dangerouslySetInnerHTML={{__html: product.descriptionHtml}}
                  />
                ) : (
                  <p className="font-body text-sm text-neutral-700 leading-relaxed m-0">
                    {product.description ||
                      `${product.title} — Contemporary women's piece curated for the CRUSH CLOTHING Atelier collection.`}
                  </p>
                )}
              </div>

              <div className="lg:col-span-4 p-6 bg-[#FAF8F5] rounded-2xl border border-[#E7E0D6] space-y-4 shadow-xs">
                <span className="font-display text-[10px] font-bold tracking-[0.22em] uppercase text-[#78716C] block">
                  Piece Summary
                </span>
                <dl className="space-y-3 text-xs m-0">
                  <div className="flex justify-between gap-4 border-b border-[#E7E0D6] pb-2">
                    <dt className="font-display uppercase tracking-wider text-neutral-500">Category</dt>
                    <dd className="font-body font-semibold text-neutral-900 m-0">
                      {resolvedCategory?.title || product.productType || 'Atelier'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 border-b border-[#E7E0D6] pb-2">
                    <dt className="font-display uppercase tracking-wider text-neutral-500">Selected</dt>
                    <dd className="font-body font-semibold text-neutral-900 m-0">
                      {Object.values(selectedOptions).join(' / ') || 'Standard'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 border-b border-[#E7E0D6] pb-2">
                    <dt className="font-display uppercase tracking-wider text-neutral-500">Status</dt>
                    <dd className="font-body font-semibold text-emerald-700 m-0">
                      {isAvailable ? 'In Stock' : 'Sold Out'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="font-display uppercase tracking-wider text-neutral-500">Returns</dt>
                    <dd className="font-body font-semibold text-neutral-900 m-0">
                      7-Day Window
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          )}

          {/* TAB 2: FABRIC, SHIPPING & CARE STANDARDS */}
          {activeSpecsTab === 'fabric' && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="p-5 bg-[#FAF8F5] rounded-2xl border border-[#E7E0D6] space-y-1.5 shadow-xs">
                <span className="font-display text-[10px] uppercase tracking-widest text-neutral-400 block">
                  Material &amp; Specs
                </span>
                <strong className="font-display text-sm uppercase text-neutral-900 block">
                  See Description
                </strong>
                <p className="font-body text-xs text-neutral-600 m-0 pt-1">
                  Exact fabric composition and garment care guidelines for {product.title} are detailed in the Details tab.
                </p>
              </div>

              <div className="p-5 bg-[#FAF8F5] rounded-2xl border border-[#E7E0D6] space-y-1.5 shadow-xs">
                <span className="font-display text-[10px] uppercase tracking-widest text-neutral-400 block">
                  Dispatch Window
                </span>
                <strong className="font-display text-sm uppercase text-neutral-900 block">
                  24H Atelier Processing
                </strong>
                <p className="font-body text-xs text-neutral-600 m-0 pt-1">
                  Orders are inspected and dispatched with tracking. Shipping is calculated at checkout based on your delivery address and order weight.
                </p>
              </div>

              <div className="p-5 bg-[#FAF8F5] rounded-2xl border border-[#E7E0D6] space-y-1.5 shadow-xs">
                <span className="font-display text-[10px] uppercase tracking-widest text-neutral-400 block">
                  Return Policy
                </span>
                <strong className="font-display text-sm uppercase text-neutral-900 block">
                  7-Day Returns
                </strong>
                <p className="font-body text-xs text-neutral-600 m-0 pt-1">
                  Damaged items and size issues may be returned within 7 days of delivery for a refund in 5–7 business days. Other eligible requests qualify for replacement (final sale items excluded).
                </p>
              </div>

              <div className="p-5 bg-[#FAF8F5] rounded-2xl border border-[#E7E0D6] space-y-1.5 shadow-xs">
                <span className="font-display text-[10px] uppercase tracking-widest text-neutral-400 block">
                  Client Concierge
                </span>
                <strong className="font-display text-sm uppercase text-neutral-900 block">
                  Personal Fit Support
                </strong>
                <p className="font-body text-xs text-neutral-600 m-0 pt-1">
                  Questions on sizing or styling? Reach our team at{' '}
                  <Link
                    to="/contact"
                    className="font-semibold text-neutral-900 underline underline-offset-2"
                  >
                    Contact Us
                  </Link>{' '}
                  before ordering.
                </p>
              </div>
            </div>
          )}

          {/* TAB 3: DYNAMIC SIZE & VARIANT MATRIX */}
          {activeSpecsTab === 'measurements' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-8 overflow-x-auto rounded-2xl border border-neutral-200 bg-white shadow-xs">
                <table className="w-full text-left font-body text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-[#1C1917] text-white font-display uppercase tracking-wider text-xs whitespace-nowrap">
                      <th className="py-3.5 px-4">Variant</th>
                      <th className="py-3.5 px-4">Price</th>
                      <th className="py-3.5 px-4">Availability</th>
                      <th className="py-3.5 px-4 text-right">Quick Select</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {variants.slice(0, 12).map((variant: any) => {
                      const isCurr = variant.id === activeVariant?.id;
                      return (
                        <tr
                          key={variant.id}
                          className={`transition-colors ${
                            isCurr ? 'bg-[#FAF8F5]' : 'hover:bg-neutral-50'
                          }`}
                        >
                          <td className="py-3.5 px-4 font-bold font-display text-xs sm:text-sm text-neutral-900">
                            {variant.title}
                          </td>
                          <td className="py-3.5 px-4 text-neutral-700 font-medium">
                            <Money data={variant.price} />
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`text-[11px] font-display uppercase font-semibold ${
                                variant.availableForSale ? 'text-emerald-700' : 'text-neutral-400'
                              }`}
                            >
                              {variant.availableForSale ? 'In Stock' : 'Sold Out'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                variant.selectedOptions?.forEach((so: any) =>
                                  handleSelectOption(so.name, so.value),
                                );
                              }}
                              className={`px-3.5 py-1.5 rounded-full text-xs font-display uppercase font-bold border transition-colors cursor-pointer ${
                                isCurr
                                  ? 'bg-[#1C1917] text-white border-[#1C1917]'
                                  : 'border-neutral-300 bg-white text-neutral-900 hover:border-[#1C1917] hover:bg-[#1C1917] hover:text-white'
                              }`}
                            >
                              {isCurr ? 'Selected' : 'Select'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Sizing Advisor & Unit Toggle Card */}
              <div className="lg:col-span-4 p-6 bg-[#FAF8F5] rounded-2xl border border-[#E7E0D6] space-y-3.5 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-[10px] font-bold tracking-widest uppercase text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                    Size Reference
                  </span>
                  <div className="inline-flex rounded-full border border-[#E7E0D6] bg-white p-0.5 text-[10px] font-display font-bold uppercase">
                    <button
                      type="button"
                      onClick={() => setMeasureUnit('in')}
                      className={`px-2.5 py-0.5 rounded-full border-0 cursor-pointer ${
                        measureUnit === 'in' ? 'bg-[#1C1917] text-white' : 'bg-transparent text-neutral-600'
                      }`}
                    >
                      in
                    </button>
                    <button
                      type="button"
                      onClick={() => setMeasureUnit('cm')}
                      className={`px-2.5 py-0.5 rounded-full border-0 cursor-pointer ${
                        measureUnit === 'cm' ? 'bg-[#1C1917] text-white' : 'bg-transparent text-neutral-600'
                      }`}
                    >
                      cm
                    </button>
                  </div>
                </div>
                <table className="w-full text-left text-[11px] font-body border-collapse">
                  <thead>
                    <tr className="border-b border-[#E7E0D6] text-neutral-500 font-display text-[10px] uppercase">
                      <th className="py-1.5">Size</th>
                      <th className="py-1.5">Bust</th>
                      <th className="py-1.5">Waist</th>
                      <th className="py-1.5">Hips</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7E0D6]/60 text-neutral-800">
                    {[
                      {s: 'XS (0-2)', b: [32, 81], w: [25, 64], h: [35, 89]},
                      {s: 'S (4-6)', b: [34, 86], w: [27, 69], h: [37, 94]},
                      {s: 'M (8-10)', b: [36, 91], w: [29, 74], h: [39, 99]},
                      {s: 'L (12-14)', b: [39, 99], w: [32, 81], h: [42, 107]},
                      {s: 'XL (16)', b: [42, 107], w: [35, 89], h: [45, 114]},
                    ].map((row) => (
                      <tr key={row.s}>
                        <td className="py-1.5 font-semibold">{row.s}</td>
                        <td className="py-1.5">{measureUnit === 'in' ? `${row.b[0]}"` : `${row.b[1]} cm`}</td>
                        <td className="py-1.5">{measureUnit === 'in' ? `${row.w[0]}"` : `${row.w[1]} cm`}</td>
                        <td className="py-1.5">{measureUnit === 'in' ? `${row.h[0]}"` : `${row.h[1]} cm`}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(true)}
                  className="crush-btn crush-btn-primary w-full"
                >
                  ✦ Open Size Advisor Modal →
                </button>
              </div>
            </div>
          )}
        </section>

        <ProductVideoSection
          videos={productVideos}
          productHandle={product.handle}
        />

        <ProductReviewsSection
          productId={product.id}
          productHandle={product.handle}
          isLoggedIn={isLoggedIn}
          productTitle={product.title}
          descriptionText={product.description || ''}
          availableSizes={
            product.options
              ?.find((o: any) => /size/i.test(o.name || ''))
              ?.optionValues?.map((v: any) => v.name)
              .filter(Boolean) || []
          }
          onSummaryChange={setReviewSummary}
        />

        {/* ========================================================
            EDITORIAL MID-PAGE SPOTLIGHT: LIVE PIECE OVERVIEW
           ======================================================== */}
        <section className="mt-16 sm:mt-24 py-12 sm:py-16 border-t border-b border-[#E7E0D6] bg-[#FAF8F5] rounded-3xl my-8">
          <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 items-center px-6">
            <div className="md:col-span-5 aspect-[3/4] overflow-hidden rounded-2xl border border-[#E7E0D6] shadow-md bg-white">
              {(images[1] || images[0]) ? (
                <img
                  src={optimizeImageUrl((images[1] || images[0]).url, 640)}
                  alt={product.title}
                  className="w-full h-full object-cover object-top"
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                <div className="w-full h-full bg-[#F5F1EB] flex items-center justify-center font-display text-xs uppercase tracking-widest text-black/40">
                  Atelier Silhouette
                </div>
              )}
            </div>
            <div className="md:col-span-7 space-y-4 md:pl-6">
              <span className="font-display text-[10px] font-bold tracking-[0.3em] uppercase text-[#78716C] block">
                {resolvedCategory?.title || 'The Atelier Collection'}
              </span>
              <h2 className="font-serif font-normal text-3xl sm:text-4xl text-[#1C1917] leading-tight m-0">
                {product.title}
              </h2>
              <p className="font-body text-sm sm:text-base text-neutral-600 leading-relaxed m-0">
                {summaryExcerpt ||
                  'Curated by CRUSH CLOTHING for modern versatility, clean tailoring, and effortless day-to-evening dressing.'}
              </p>
              <div className="pt-2 flex flex-wrap gap-4 text-xs font-display uppercase tracking-wider text-neutral-800">
                <span className="flex items-center gap-1.5">
                  <span className="text-amber-700">✦</span> Quality Checked
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="text-amber-700">✦</span> 7-Day Returns
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="text-amber-700">✦</span> Shipping at checkout
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================
            RELATED PIECES (COMPLETE THE LOOK)
           ======================================================== */}
        {related && related.length > 0 && (
          <section className="mt-20 sm:mt-28 pt-16 border-t border-neutral-100">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="font-display text-[10px] font-semibold tracking-[0.25em] text-neutral-400 uppercase m-0 mb-1">
                  Atelier Pairing
                </p>
                <h2 className="font-serif font-normal text-3xl sm:text-4xl text-neutral-900 m-0">
                  Complete The Collection
                </h2>
              </div>
              <Link
                to="/collections/all"
                className="font-display text-xs font-semibold tracking-wider uppercase text-neutral-900 hover:underline underline-offset-4 no-underline"
              >
                Browse All Pieces →
              </Link>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
              {related.map((relProduct: any) => (
                <ProductItem key={relProduct.id} product={relProduct} loading="lazy" />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* ========================================================
          DYNAMIC SIZING ADVISOR MODAL
         ======================================================== */}
      <SizeAdvisorModal
        isOpen={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        product={product}
        availableSizes={
          meaningfulOptions.find((o: any) => isSizeOption(o.name))?.values || [
            'S',
            'M',
            'L',
          ]
        }
        currentSize={
          selectedOptions[
            meaningfulOptions.find((o: any) => isSizeOption(o.name))?.name || 'Size'
          ] || 'S'
        }
        onSelectSize={(size: string) =>
          handleSelectOption(
            meaningfulOptions.find((o: any) => isSizeOption(o.name))?.name || 'Size',
            size,
          )
        }
        onAddToCart={(size: string) => {
          const sizeOptName =
            meaningfulOptions.find((o: any) => isSizeOption(o.name))?.name || 'Size';
          handleSelectOption(sizeOptName, size);

          // Find exact variant matching this recommended size
          const targetVariant =
            variants.find((v: any) =>
              v.selectedOptions?.every((so: any) => {
                if (so.name === sizeOptName) return so.value.toLowerCase() === size.toLowerCase();
                return so.value === selectedOptions[so.name];
              })
            ) ||
            variants.find((v: any) =>
              v.selectedOptions?.some(
                (so: any) => so.name === sizeOptName && so.value.toLowerCase() === size.toLowerCase()
              )
            ) ||
            activeVariant;

          if (targetVariant?.id) {
            void cartFetcher.submit(
              {
                [CartForm.INPUT_NAME]: JSON.stringify({
                  action: CartForm.ACTIONS.LinesAdd,
                  inputs: {
                    lines: [
                      {
                        merchandiseId: targetVariant.id,
                        quantity: 1,
                        selectedVariant: targetVariant,
                      },
                    ],
                  },
                }),
              },
              {method: 'POST', action: '/cart'}
            );
          }
          open('cart');
          setAddedToast(true);
          setTimeout(() => setAddedToast(false), 3000);
        }}
      />

      {/* ========================================================
          STICKY QUICK-ADD FLOATING BAR (sits cleanly above MobileBottomNav & hides when drawers open)
         ======================================================== */}
      <div
        className={`fixed bottom-[calc(60px+env(safe-area-inset-bottom))] md:bottom-0 inset-x-0 z-[25] bg-white/95 backdrop-blur-xl border-t border-[#E7E0D6] py-2.5 sm:py-3 px-3 sm:px-8 md:pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-2xl transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isStickyVisible && asideType === 'closed' && !isZoomModalOpen && !sizeGuideOpen
            ? 'translate-y-0 opacity-100'
            : 'translate-y-full opacity-0 pointer-events-none'
        }`}
        aria-hidden={!isStickyVisible || asideType !== 'closed' || isZoomModalOpen || sizeGuideOpen}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {images[activeImageIndex] && (
              <div className="hidden sm:block w-10 h-13 rounded-lg bg-neutral-100 shrink-0 overflow-hidden border border-neutral-200">
                <img
                  src={optimizeImageUrl(images[activeImageIndex].url, 120)}
                  alt={product.title}
                  className="w-full h-full object-cover object-top"
                  loading="lazy"
                  decoding="async"
                />
              </div>
            )}
            <div className="min-w-0">
              <h4 className="hidden sm:block font-serif text-base font-normal tracking-normal text-neutral-900 m-0 truncate">
                {product.title}
              </h4>
              <div className="font-display text-xs sm:text-[11px] tracking-wide text-neutral-500 m-0 flex items-center gap-2">
                <span className="font-bold text-neutral-900 text-sm sm:text-xs">
                  <Money data={price} />
                </span>
                <span className="text-neutral-300">•</span>
                <button
                  type="button"
                  onClick={() =>
                    sizeSelectorRef.current?.scrollIntoView({behavior: 'smooth', block: 'center'})
                  }
                  className="text-neutral-800 uppercase font-semibold bg-[#FAF8F5] border border-[#E7E0D6] rounded-full px-2.5 py-0.5 text-[10px] cursor-pointer hover:border-neutral-900"
                >
                  {Object.values(selectedOptions).join(' / ') || 'Select Size'}
                </button>
              </div>
            </div>
          </div>

          <div className="flex-1 sm:flex-none flex items-center justify-end gap-2 sm:gap-4">
            <AddToCartButton
              disabled={!isAvailable}
              onClick={handleAddToCart}
              lines={[
                {
                  merchandiseId: activeVariant.id,
                  quantity,
                  selectedVariant: activeVariant,
                },
              ]}
            >
              <span
                className={`w-full sm:w-auto rounded-full py-2.5 px-5 sm:py-3 sm:px-8 text-xs font-bold tracking-widest uppercase shadow-md transition-all flex items-center justify-center ${
                  isAvailable ? 'bg-neutral-900 group-hover:bg-neutral-800 text-white group-hover:shadow-lg active:scale-95 cursor-pointer'
                    : 'bg-neutral-200 text-neutral-400 cursor-not-allowed'
                }`}
              >
                {isAvailable ? 'Add To Bag →' : 'Sold Out'}
              </span>
            </AddToCartButton>
          </div>
        </div>
      </div>

      {/* ========================================================
          HIGH-RESOLUTION FABRIC TEXTURE & LIGHTBOX MODAL
         ======================================================== */}
      {isZoomModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="High-resolution fabric inspect"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/92 backdrop-blur-md animate-fadeIn"
        >
          <button
            type="button"
            className="absolute inset-0 w-full h-full bg-transparent border-none cursor-default"
            onClick={() => setIsZoomModalOpen(false)}
            aria-label="Close fabric inspect backdrop"
          />

          <div className="relative max-w-4xl w-full max-h-[92vh] flex flex-col items-center justify-center z-10 pointer-events-auto">
            <div className="w-full flex items-center justify-between pb-3 text-white">
              <span className="font-display text-xs tracking-widest uppercase">
                {product.title} • High-Resolution Atelier Inspection
              </span>
              <button
                type="button"
                onClick={() => setIsZoomModalOpen(false)}
                className="font-display text-xs tracking-widest uppercase hover:text-white cursor-pointer bg-white/10 px-3 py-1 rounded-full border border-white/20"
                aria-label="Close fabric inspect"
              >
                ✕ Close ESC
              </button>
            </div>

            <div className="relative overflow-hidden rounded-2xl border border-white/20 shadow-2xl bg-black max-h-[80vh] flex items-center justify-center">
              {images[activeImageIndex] && (
                <button
                  type="button"
                  onClick={() => setIsZoomModalOpen(false)}
                  className="p-0 border-0 bg-transparent cursor-zoom-out block"
                  aria-label="Close zoom preview"
                >
                  <img
                    src={optimizeImageUrl(images[activeImageIndex].url, 1400)}
                    alt={product.title}
                    className="max-h-[78vh] w-auto object-contain"
                  />
                </button>
              )}

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      prevImage();
                    }}
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 hover:bg-black text-white border border-white/30 flex items-center justify-center cursor-pointer text-base"
                    aria-label="Previous image"
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      nextImage();
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 hover:bg-black text-white border border-white/30 flex items-center justify-center cursor-pointer text-base"
                    aria-label="Next image"
                  >
                    →
                  </button>
                </>
              )}
            </div>

            <div className="mt-3 text-center">
              <span className="font-display text-[10px] font-semibold tracking-[0.25em] uppercase text-white/70">
                Angle {activeImageIndex + 1} of {images.length} • Click image or ESC to close
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Shopify Hydrogen Analytics Tracker */}
      {activeVariant?.id && (
        <Analytics.ProductView
          data={{
            products: [
              {
                id: product.id,
                title: product.title,
                price: price.amount || '0',
                vendor: 'CRUSH CLOTHING',
                variantId: activeVariant.id || '',
                variantTitle: activeVariant.title || '',
                quantity: 1,
              },
            ],
          }}
        />
      )}
    </div>
  );
}

const PRODUCT_VARIANT_FRAGMENT = `#graphql
  fragment ProductVariant on ProductVariant {
    availableForSale
    compareAtPrice {
      amount
      currencyCode
    }
    id
    image {
      __typename
      id
      url
      altText
      width
      height
    }
    price {
      amount
      currencyCode
    }
    product {
      title
      handle
    }
    selectedOptions {
      name
      value
    }
    sku
    title
    unitPrice {
      amount
      currencyCode
    }
  }
` as const;

const PRODUCT_FRAGMENT = `#graphql
  fragment Product on Product {
    id
    title
    vendor
    handle
    productType
    descriptionHtml
    description
    tags
    options {
      id
      name
      values
    }
    featuredImage {
      id
      url
      altText
      width
      height
    }
    images(first: 50) {
      nodes {
        id
        url
        altText
        width
        height
      }
    }
    media(first: 20) {
      nodes {
        mediaContentType
        ... on MediaImage {
          id
          image {
            url
            altText
            width
            height
          }
        }
        ... on Video {
          id
          previewImage {
            url
          }
          sources {
            url
            mimeType
          }
        }
      }
    }
    metafields(
      identifiers: [
        {namespace: "custom", key: "model_height"}
        {namespace: "custom", key: "model_size"}
        {namespace: "custom", key: "model_wearing_size"}
        {namespace: "custom", key: "material"}
        {namespace: "custom", key: "fabric"}
        {namespace: "custom", key: "care_instructions"}
        {namespace: "custom", key: "fit_notes"}
        {namespace: "custom", key: "fit_info"}
        {namespace: "custom", key: "origin"}
        {namespace: "custom", key: "product_origin"}
        {namespace: "custom", key: "ugc_videos"}
        {namespace: "custom", key: "packaging_image"}
        {namespace: "custom", key: "fulfillment_note"}
        {namespace: "custom", key: "return_note"}
      ]
    ) {
      key
      value
    }
    selectedOrFirstAvailableVariant(selectedOptions: $selectedOptions, ignoreUnknownOptions: true, caseInsensitiveMatch: true) {
      ...ProductVariant
    }
    variants(first: 250) {
      nodes {
        ...ProductVariant
      }
    }
    collections(first: 5) {
      nodes {
        id
        handle
        title
      }
    }
    seo {
      description
      title
    }
  }
  ${PRODUCT_VARIANT_FRAGMENT}
` as const;

const PRODUCT_QUERY = `#graphql
  query Product(
    $country: CountryCode
    $language: LanguageCode
    $handle: String!
    $selectedOptions: [SelectedOptionInput!]!
  ) @inContext(country: $country, language: $language) {
    product(handle: $handle) {
      ...Product
    }
  }
  ${PRODUCT_FRAGMENT}
` as const;

const RELATED_PRODUCTS_QUERY = `#graphql
  query RelatedProducts(
    $country: CountryCode
    $language: LanguageCode
    $first: Int
  ) @inContext(country: $country, language: $language) {
    products(first: $first) {
      nodes {
        id
        title
        handle
        productType
        tags
        collections(first: 5) {
          nodes {
            id
            handle
            title
          }
        }
        featuredImage {
          id
          url
          altText
          width
          height
        }
        priceRange {
          minVariantPrice {
            amount
            currencyCode
          }
        }
      }
    }
  }
` as const;
