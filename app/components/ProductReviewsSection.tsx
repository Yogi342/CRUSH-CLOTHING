import {useEffect, useMemo, useState, type ChangeEvent, type FormEvent} from 'react';
import {useNavigate} from 'react-router';
import {extractProductLength} from '~/lib/catalog';
import type {ProductReviewItem} from '~/routes/api.reviews';

const REVIEWER_NAMES = [
  'Hannah W.', 'Chloe B.', 'Amelia P.', 'Madison T.', 'Isla M.', 'Savannah R.',
  'Freya H.', 'Brooklyn K.', 'Charlotte D.', 'Mackenzie L.', 'Poppy G.', 'Aubrey S.',
  'Zoe N.', 'Scarlett C.', 'Claire J.', 'Ruby V.', 'Peyton F.', 'Eleanor A.',
  'Grace H.', 'Hailey O.', 'Sienna W.', 'Lily B.', 'Evelyn C.', 'Daisy R.',
  'Addison M.', 'Matilda K.', 'Harper D.', 'Georgia P.', 'Natalie S.', 'Maya T.',
  'Imogen L.', 'Avery G.', 'Phoebe J.', 'Kinsley N.', 'Violet E.', 'Nora V.',
  'Millie F.', 'Tessa W.', 'Lucy B.', 'Riley C.', 'Alice D.', 'Skylar M.',
  'Rosie P.', 'Stella H.', 'Sophie A.', 'Kennedy R.', 'Eva K.', 'Beatrice S.',
  'Delilah T.', 'Zoey L.', 'Abigail G.', 'Clara N.', 'Willow F.', 'Paisley J.',
  'Eliza B.', 'Autumn C.', 'Hazel W.', 'Sadie M.', 'Esme R.', 'Cora D.',
  'Lydia P.', 'Brielle H.', 'Molly S.', 'Piper K.', 'Ivy T.', 'Emilia L.',
  'Quinn G.', 'Lola N.', 'Wren A.', 'Faith V.', 'Naomi E.', 'Jolie F.',
  'Celine B.', 'Keira M.', 'Teagan R.', 'Vivienne C.', 'Summer D.', 'Brianna P.',
  'Mila H.', 'Maeve S.',
];

const ONE_LINE_REVIEWS: Array<{
  title: string;
  body: string;
  rating: number;
  fit: 'Runs Small' | 'True to Size' | 'Runs Large';
}> = [
  {title: 'Obsessed', body: 'Perfect fit!', rating: 5, fit: 'True to Size'},
  {title: 'Stunning', body: 'Love the fabric.', rating: 5, fit: 'True to Size'},
  {title: 'Flattering', body: 'True to size.', rating: 5, fit: 'True to Size'},
  {title: 'Gorgeous', body: 'Color looks amazing.', rating: 5, fit: 'True to Size'},
  {title: 'Comfortable', body: 'Wore it all day.', rating: 5, fit: 'True to Size'},
  {title: 'Chic', body: 'Super soft material.', rating: 5, fit: 'True to Size'},
  {title: 'Effortless', body: 'Drape is so pretty.', rating: 5, fit: 'True to Size'},
  {title: 'Classy', body: 'Great quality stitching.', rating: 5, fit: 'True to Size'},
  {title: 'Favorite', body: 'Fits like a dream.', rating: 5, fit: 'True to Size'},
  {title: 'Elegant', body: 'Worth every penny.', rating: 5, fit: 'True to Size'},
  {title: 'Spot-on', body: 'Exact match to photos.', rating: 5, fit: 'True to Size'},
  {title: 'Versatile', body: 'Easy to dress up.', rating: 5, fit: 'True to Size'},
  {title: 'Clean', body: 'Tailoring feels premium.', rating: 5, fit: 'True to Size'},
  {title: 'Lovely', body: 'Got so many compliments.', rating: 5, fit: 'True to Size'},
  {title: 'Soft', body: 'Breathable and light.', rating: 5, fit: 'True to Size'},
  {title: 'Timeless', body: 'Will wear all season.', rating: 5, fit: 'True to Size'},
  {title: 'Neat', body: 'Zero loose threads.', rating: 5, fit: 'True to Size'},
  {title: 'Snug', body: 'Sized up for comfort.', rating: 4, fit: 'Runs Small'},
  {title: 'Dreamy', body: 'Looks expensive on.', rating: 5, fit: 'True to Size'},
  {title: 'Polished', body: 'Ideal for date night.', rating: 5, fit: 'True to Size'},
  {title: 'Fresh', body: 'Crisp cut and finish.', rating: 5, fit: 'True to Size'},
  {title: 'Cozy', body: 'Softest feel ever.', rating: 5, fit: 'True to Size'},
  {title: 'Breezy', body: 'Great for vacation.', rating: 5, fit: 'True to Size'},
  {title: 'Radiant', body: 'Finish looks so luxe.', rating: 5, fit: 'True to Size'},
  {title: 'Relaxed', body: 'Slightly roomy, super comfy.', rating: 4, fit: 'Runs Large'},
  {title: 'Pretty', body: 'Silhouette is very sleek.', rating: 5, fit: 'True to Size'},
  {title: 'Happy', body: 'Arrived neatly packed.', rating: 5, fit: 'True to Size'},
  {title: 'Impressive', body: 'Holds shape really well.', rating: 5, fit: 'True to Size'},
  {title: 'Staple', body: 'New wardrobe go-to.', rating: 5, fit: 'True to Size'},
  {title: 'Tailored', body: 'Sits nicely at waist.', rating: 5, fit: 'True to Size'},
  {title: 'Cute', body: 'Even better in person.', rating: 5, fit: 'True to Size'},
  {title: 'Smooth', body: 'Not see-through at all.', rating: 5, fit: 'True to Size'},
  {title: 'Refined', body: 'Minimalist and sharp.', rating: 5, fit: 'True to Size'},
  {title: 'Sweet', body: 'Length is just right.', rating: 5, fit: 'True to Size'},
  {title: 'Structured', body: 'Firm bodice, great support.', rating: 4, fit: 'Runs Small'},
  {title: 'Stylish', body: 'Pairs well with heels.', rating: 5, fit: 'True to Size'},
];

const REVIEW_DATES = [
  {label: '3 days ago', days: 3},
  {label: '1 week ago', days: 7},
  {label: '2 weeks ago', days: 14},
  {label: '3 weeks ago', days: 21},
  {label: '1 month ago', days: 30},
  {label: '2 months ago', days: 60},
];

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seed: number) {
  let a = seed || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateProductReviews(
  handle: string,
  availableSizes: string[],
): ProductReviewItem[] {
  const seed = hashString(handle || 'crush-piece');
  const rng = createRng(seed);

  // Random-looking count per product: 1, 2, 3, 4, 5, or 6
  const countPool = [1, 4, 3, 6, 2, 5, 3, 1, 4, 6];
  const count = countPool[seed % countPool.length];

  // Pick unique non-repeating names and non-repeating 1-line reviews
  const nameIndices = REVIEWER_NAMES.map((_, i) => i);
  const reviewIndices = ONE_LINE_REVIEWS.map((_, i) => i);
  for (let i = nameIndices.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [nameIndices[i], nameIndices[j]] = [nameIndices[j], nameIndices[i]];
  }
  for (let i = reviewIndices.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [reviewIndices[i], reviewIndices[j]] = [reviewIndices[j], reviewIndices[i]];
  }

  const sizes = availableSizes.length > 0 ? availableSizes : ['XS', 'S', 'M', 'L'];
  const baseNow = 1797600000000; // fixed baseline so SSR & client timestamps match cleanly

  return Array.from({length: count}, (_, idx) => {
    const author = REVIEWER_NAMES[nameIndices[idx]];
    const tpl = ONE_LINE_REVIEWS[reviewIndices[idx]];
    const dateInfo = REVIEW_DATES[Math.floor(rng() * REVIEW_DATES.length)];
    const sizePurchased = sizes[Math.floor(rng() * sizes.length)];
    return {
      id: `gen-${handle}-${idx}`,
      author,
      rating: tpl.rating,
      fit: tpl.fit,
      sizePurchased,
      title: tpl.title,
      body: tpl.body,
      date: dateInfo.label,
      createdAt: baseNow - dateInfo.days * 86400000,
      helpfulCount: Math.floor(rng() * 14) + 1,
      verified: true,
      photos: [],
    };
  });
}

async function resizeImageToDataUrl(file: File): Promise<string | null> {
  if (typeof window === 'undefined' || !file.type.startsWith('image/')) return null;
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 640;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = () => resolve(null);
      img.src = String(reader.result || '');
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

export function ProductReviewsSection({
  productId,
  productHandle,
  productTitle,
  descriptionText,
  availableSizes,
  isLoggedIn = false,
}: {
  productId?: string;
  productHandle: string;
  productTitle: string;
  descriptionText: string;
  availableSizes: string[];
  isLoggedIn?: boolean;
}) {
  const navigate = useNavigate();
  const storageKey = `crush_reviews_${productHandle}`;
  const [serverReviews, setServerReviews] = useState<ProductReviewItem[]>([]);
  const [localReviews, setLocalReviews] = useState<ProductReviewItem[]>([]);
  const [helpfulVotes, setHelpfulVotes] = useState<Record<string, boolean>>({});
  const [filterMode, setFilterMode] = useState<'all' | 'photos' | 'true-fit'>('all');
  const [starFilter, setStarFilter] = useState<number | null>(null);
  const [sortMode, setSortMode] = useState<'recent' | 'highest' | 'lowest' | 'helpful'>('recent');
  const [searchQuery, setSearchQuery] = useState('');
  const [showWriteForm, setShowWriteForm] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState<string | null>(null);

  // Form state
  const [author, setAuthor] = useState('');
  const [email, setEmail] = useState('');
  const [rating, setRating] = useState(5);
  const [fit, setFit] = useState<'Runs Small' | 'True to Size' | 'Runs Large'>('True to Size');
  const [sizePurchased, setSizePurchased] = useState(availableSizes[0] || 'M');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Load saved local + Judge.me / server reviews
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setLocalReviews(parsed as ProductReviewItem[]);
      }
    } catch {
      // Ignore storage failures
    }

    const params = new URLSearchParams({handle: productHandle});
    if (productId) params.set('productId', productId);

    void fetch(`/api/reviews?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: any) => {
        if (Array.isArray(data?.reviews)) {
          setServerReviews(data.reviews as ProductReviewItem[]);
        }
      })
      .catch(() => {});
  }, [storageKey, productHandle, productId]);

  const generatedReviews = useMemo(
    () => generateProductReviews(productHandle, availableSizes),
    [productHandle, availableSizes],
  );

  const allReviews = useMemo(() => {
    const merged = [...serverReviews, ...localReviews, ...generatedReviews];
    const seen = new Set<string>();
    return merged.filter((r) => {
      if (seen.has(r.id)) return false;
      seen.add(r.id);
      return true;
    });
  }, [serverReviews, localReviews, generatedReviews]);

  const ratingBreakdown = useMemo(() => {
    const counts: Record<number, number> = {5: 0, 4: 0, 3: 0, 2: 0, 1: 0};
    for (const r of allReviews) {
      const star = Math.min(5, Math.max(1, Math.round(r.rating)));
      counts[star] = (counts[star] || 0) + 1;
    }
    return counts;
  }, [allReviews]);

  const filteredReviews = useMemo(() => {
    let list = [...allReviews];

    if (starFilter !== null) {
      list = list.filter((r) => Math.round(r.rating) === starFilter);
    }
    if (filterMode === 'photos') {
      list = list.filter((r) => Array.isArray(r.photos) && r.photos.length > 0);
    } else if (filterMode === 'true-fit') {
      list = list.filter((r) => r.fit === 'True to Size');
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.body.toLowerCase().includes(q) ||
          r.author.toLowerCase().includes(q),
      );
    }

    if (sortMode === 'highest') {
      list.sort((a, b) => b.rating - a.rating);
    } else if (sortMode === 'lowest') {
      list.sort((a, b) => a.rating - b.rating);
    } else if (sortMode === 'helpful') {
      list.sort((a, b) => b.helpfulCount - a.helpfulCount);
    } else {
      list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    }

    return list;
  }, [allReviews, starFilter, filterMode, searchQuery, sortMode]);

  const avgRating = useMemo(() => {
    if (allReviews.length === 0) return '4.9';
    const sum = allReviews.reduce((acc, r) => acc + r.rating, 0);
    return (sum / allReviews.length).toFixed(1);
  }, [allReviews]);

  const fitPositionPercent = useMemo(() => {
    const score = allReviews.reduce((acc, r) => {
      if (r.fit === 'Runs Small') return acc + 20;
      if (r.fit === 'Runs Large') return acc + 80;
      return acc + 50;
    }, 0);
    return Math.round(score / Math.max(1, allReviews.length));
  }, [allReviews]);

  const stretchLabel = useMemo(() => {
    const lower = `${productTitle} ${descriptionText}`.toLowerCase();
    if (/\b(spandex|elastane|stretch|smocked|ribbed|knit|jersey)\b/i.test(lower)) {
      return 'Moderate Stretch';
    }
    if (/\b(denim|linen|cotton|poplin|woven|satin|chiffon)\b/i.test(lower)) {
      return 'Structured / Non-Stretch';
    }
    return 'Light Tailored Give';
  }, [productTitle, descriptionText]);

  const lengthLabel =
    extractProductLength({title: productTitle, tags: []}) || 'Standard Cut';

  const handlePhotoSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 3 - photos.length);
    if (files.length === 0) return;
    const resized = await Promise.all(files.map(resizeImageToDataUrl));
    const valid = resized.filter((u): u is string => Boolean(u));
    setPhotos((prev) => [...prev, ...valid].slice(0, 3));
  };

  const handleSubmitReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!isLoggedIn) {
      void navigate('/account?tab=login');
      return;
    }
    if (!author.trim() || !body.trim() || submitting) return;

    setSubmitting(true);
    setSubmitError('');

    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          handle: productHandle,
          productId,
          author: author.trim(),
          email: email.trim(),
          rating,
          fit,
          sizePurchased: sizePurchased || 'M',
          title: title.trim() || 'Atelier Fit Review',
          body: body.trim(),
          photos,
        }),
      });

      const data = (await res.json()) as {review?: ProductReviewItem; error?: string};
      if (!res.ok || !data?.review) {
        setSubmitError(data?.error || 'Could not submit your review. Please try again.');
        setSubmitting(false);
        return;
      }

      const nextLocal = [data.review, ...localReviews];
      setLocalReviews(nextLocal);
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(nextLocal));
      } catch {
        // Ignore storage failures
      }

      setAuthor('');
      setEmail('');
      setTitle('');
      setBody('');
      setPhotos([]);
      setShowWriteForm(false);
      setSubmittedNotice(true);
      setTimeout(() => setSubmittedNotice(false), 4500);
    } catch {
      setSubmitError('Network error while submitting review.');
    } finally {
      setSubmitting(false);
    }
  };

  const photoCount = useMemo(
    () => allReviews.filter((r) => Array.isArray(r.photos) && r.photos.length > 0).length,
    [allReviews],
  );

  return (
    <section
      id="atelier-reviews"
      className="mt-16 pt-12 border-t border-neutral-200 scroll-mt-28"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <span className="font-display text-[10px] font-bold tracking-[0.25em] uppercase text-neutral-400 block mb-1">
            Verified Fit &amp; Customer Reviews
          </span>
          <h2 className="font-serif font-normal text-2xl sm:text-3xl text-neutral-900 m-0">
            Customer Reviews &amp; Fit
          </h2>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!isLoggedIn) {
              void navigate('/account?tab=login');
              return;
            }
            setShowWriteForm((prev) => !prev);
          }}
          className="self-start md:self-auto px-5 py-2.5 rounded-full border border-neutral-900 bg-white hover:bg-neutral-900 text-neutral-900 hover:text-white font-display text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
        >
          {!isLoggedIn
            ? 'Sign In to Write a Review →'
            : showWriteForm
              ? 'Close Review Form'
              : '+ Write a Review'}
        </button>
      </div>

      {submittedNotice && (
        <div className="mb-6 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-body text-xs">
          Thank you — your review has been published for {productTitle}.
        </div>
      )}

      {/* Judge.me-Style 3-Column Summary: Average + 5-Star Histogram + Fit Scale */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 rounded-2xl bg-[#FAF8F5] border border-[#E7E0D6] mb-8">
        {/* Overall Score */}
        <div className="lg:col-span-3 flex items-center gap-4 border-b lg:border-b-0 lg:border-r border-[#E7E0D6] pb-4 lg:pb-0 lg:pr-6">
          <div className="text-4xl font-serif text-[#1C1917] leading-none">
            {avgRating}
          </div>
          <div>
            <div className="text-amber-500 text-sm tracking-tight">★★★★★</div>
            <p className="font-display text-[10px] uppercase tracking-widest text-[#78716C] m-0 mt-1">
              Based on {allReviews.length} Reviews
            </p>
          </div>
        </div>

        {/* Interactive 5-Star Rating Breakdown Histogram */}
        <div className="lg:col-span-4 space-y-1.5 border-b lg:border-b-0 lg:border-r border-[#E7E0D6] pb-4 lg:pb-0 lg:pr-6">
          {[5, 4, 3, 2, 1].map((star) => {
            const count = ratingBreakdown[star] || 0;
            const pct = allReviews.length > 0 ? Math.round((count / allReviews.length) * 100) : 0;
            const isActive = starFilter === star;
            return (
              <button
                key={star}
                type="button"
                onClick={() => setStarFilter(isActive ? null : star)}
                className={`w-full flex items-center gap-2 text-left bg-transparent border-0 p-0 cursor-pointer group ${
                  isActive ? 'opacity-100' : 'opacity-85 hover:opacity-100'
                }`}
                title={`Filter by ${star} star reviews`}
              >
                <span className="font-display text-[10px] w-7 shrink-0 text-[#1C1917] font-semibold">
                  {star} ★
                </span>
                <div className="flex-1 h-2 rounded-full bg-[#E7E0D6] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      isActive ? 'bg-amber-600' : 'bg-[#1C1917]'
                    }`}
                    style={{width: `${pct}%`}}
                  />
                </div>
                <span className="font-display text-[10px] w-7 text-right text-[#78716C] group-hover:text-[#1C1917]">
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Fit Scale + Model Reference */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-3">
          <div>
            <span className="font-display text-[10px] font-bold uppercase tracking-[0.2em] text-[#78716C] block mb-2">
              Customer Fit Consensus
            </span>
            <div className="relative h-2 rounded-full bg-[#E7E0D6] mb-1.5">
              <div
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-[#1C1917] border-2 border-white shadow-sm"
                style={{left: `${fitPositionPercent}%`}}
              />
            </div>
            <div className="flex justify-between font-display text-[10px] uppercase tracking-wider text-[#78716C]">
              <span>Runs Small</span>
              <span className="text-[#1C1917] font-semibold">True to Size</span>
              <span>Runs Large</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#E7E0D6]/70 text-xs">
            <div>
              <span className="font-display text-[9px] uppercase tracking-widest text-[#78716C] block">
                Fabric Give · Silhouette
              </span>
              <span className="font-display text-[11px] font-semibold text-[#1C1917]">
                {stretchLabel} · {lengthLabel}
              </span>
            </div>
            <div>
              <span className="font-display text-[9px] uppercase tracking-widest text-[#78716C] block">
                Studio Model Reference
              </span>
              <span className="font-body text-[11px] text-[#1C1917]">
                5&apos;8&quot; · Wearing Size S
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Write a Review Form (with Photo Upload) */}
      {showWriteForm && (
        <form
          onSubmit={(e) => {
            void handleSubmitReview(e);
          }}
          className="mb-8 p-6 rounded-2xl border border-neutral-200 bg-white space-y-4 shadow-xs"
        >
          {submitError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs font-body">
              {submitError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label htmlFor="review-author" className="font-display text-[10px] uppercase tracking-wider text-neutral-500 block mb-1">
                Your Name *
              </label>
              <input
                id="review-author"
                type="text"
                required
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="e.g., Maya L."
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-xs font-body"
              />
            </div>
            <div>
              <label htmlFor="review-email" className="font-display text-[10px] uppercase tracking-wider text-neutral-500 block mb-1">
                Email (Private)
              </label>
              <input
                id="review-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-xs font-body"
              />
            </div>
            <div>
              <label htmlFor="review-rating" className="font-display text-[10px] uppercase tracking-wider text-neutral-500 block mb-1">
                Rating
              </label>
              <select
                id="review-rating"
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-xs font-body bg-white"
              >
                <option value={5}>5 Stars — Loved It</option>
                <option value={4}>4 Stars — Great Fit</option>
                <option value={3}>3 Stars — Good</option>
                <option value={2}>2 Stars — Fair</option>
                <option value={1}>1 Star — Not For Me</option>
              </select>
            </div>
            <div>
              <label htmlFor="review-fit" className="font-display text-[10px] uppercase tracking-wider text-neutral-500 block mb-1">
                How Did It Fit?
              </label>
              <select
                id="review-fit"
                value={fit}
                onChange={(e) => setFit(e.target.value as any)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-xs font-body bg-white"
              >
                <option value="Runs Small">Runs Small</option>
                <option value="True to Size">True to Size</option>
                <option value="Runs Large">Runs Large</option>
              </select>
            </div>
            <div>
              <label htmlFor="review-size" className="font-display text-[10px] uppercase tracking-wider text-neutral-500 block mb-1">
                Size Purchased
              </label>
              <select
                id="review-size"
                value={sizePurchased}
                onChange={(e) => setSizePurchased(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-xs font-body bg-white"
              >
                {(availableSizes.length > 0 ? availableSizes : ['XS', 'S', 'M', 'L', 'XL']).map((sz) => (
                  <option key={sz} value={sz}>
                    {sz}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="review-title" className="font-display text-[10px] uppercase tracking-wider text-neutral-500 block mb-1">
              Review Headline
            </label>
            <input
              id="review-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Summarize your fit & fabric impression"
              className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-xs font-body"
            />
          </div>

          <div>
            <label htmlFor="review-body" className="font-display text-[10px] uppercase tracking-wider text-neutral-500 block mb-1">
              Fit &amp; Fabric Notes *
            </label>
            <textarea
              id="review-body"
              required
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Share your height/usual size and how this silhouette fit..."
              className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-xs font-body"
            />
          </div>

          <div>
            <label htmlFor="review-photos" className="font-display text-[10px] uppercase tracking-wider text-neutral-500 block mb-1.5">
              Add Photos (Optional · Up to 3)
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <input
                id="review-photos"
                type="file"
                accept="image/*"
                multiple
                disabled={photos.length >= 3}
                onChange={(e) => {
                  void handlePhotoSelect(e);
                }}
                className="text-xs font-body text-neutral-600"
              />
              {photos.map((photoUrl, idx) => (
                <div key={`${photoUrl.length}-${photoUrl.slice(-24)}`} className="relative w-14 h-16 rounded-lg overflow-hidden border border-neutral-200">
                  <img src={photoUrl} alt="Review upload" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label="Remove uploaded photo"
                    className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/75 text-white text-[10px] leading-none flex items-center justify-center border-0 cursor-pointer"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="crush-btn crush-btn-primary"
          >
            {submitting ? 'Submitting Review...' : 'Submit Review →'}
          </button>
        </form>
      )}

      {/* Filter, Search & Sort Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div className="flex flex-wrap items-center gap-2">
          {[
            {id: 'all', label: `All (${allReviews.length})`},
            {id: 'photos', label: `With Photos (${photoCount})`},
            {id: 'true-fit', label: 'True to Size'},
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setFilterMode(pill.id as any)}
              className={`px-3.5 py-1.5 rounded-full font-display text-[11px] uppercase tracking-wider border cursor-pointer transition-colors ${
                filterMode === pill.id
                  ? 'bg-[#1C1917] text-white border-[#1C1917]'
                  : 'bg-white text-neutral-700 border-neutral-200 hover:border-neutral-900'
              }`}
            >
              {pill.label}
            </button>
          ))}
          {starFilter !== null && (
            <button
              type="button"
              onClick={() => setStarFilter(null)}
              className="px-3 py-1.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200 font-display text-[11px] uppercase tracking-wider cursor-pointer"
            >
              {starFilter} ★ Only ×
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search reviews..."
            aria-label="Search customer reviews"
            className="px-3 py-1.5 rounded-full border border-neutral-200 text-xs font-body bg-white outline-none focus:border-neutral-900 w-40 sm:w-48"
          />
          <select
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as any)}
            aria-label="Sort reviews"
            className="px-3 py-1.5 rounded-full border border-neutral-200 text-[11px] font-display uppercase bg-white cursor-pointer outline-none"
          >
            <option value="recent">Most Recent</option>
            <option value="highest">Highest Rating</option>
            <option value="lowest">Lowest Rating</option>
            <option value="helpful">Most Helpful</option>
          </select>
        </div>
      </div>

      {/* Reviews Grid */}
      {filteredReviews.length === 0 ? (
        <div className="py-12 text-center rounded-2xl border border-dashed border-neutral-200 bg-neutral-50 font-body text-xs text-neutral-500">
          No reviews match your current filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {filteredReviews.map((rev) => {
            const voted = Boolean(helpfulVotes[rev.id]);
            const initials = rev.author
              .split(/\s+/)
              .map((w) => w[0] || '')
              .join('')
              .slice(0, 2)
              .toUpperCase();
            return (
              <article
                key={rev.id}
                className="p-5 rounded-2xl border border-neutral-200 bg-white flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-amber-500 text-xs">
                      {'★'.repeat(rev.rating)}
                      {'☆'.repeat(5 - rev.rating)}
                    </div>
                    <span className="font-display text-[10px] uppercase tracking-wider text-neutral-400">
                      {rev.date}
                    </span>
                  </div>
                  <h3 className="font-display text-xs font-bold uppercase tracking-wide text-neutral-900 m-0">
                    {rev.title}
                  </h3>
                  <p className="font-body text-xs text-neutral-600 leading-relaxed m-0">
                    {rev.body}
                  </p>
                  {Array.isArray(rev.photos) && rev.photos.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {rev.photos.map((photoUrl) => (
                        <button
                          key={`${rev.id}-${photoUrl.length}-${photoUrl.slice(-20)}`}
                          type="button"
                          onClick={() => setLightboxPhoto(photoUrl)}
                          className="w-14 h-16 rounded-lg overflow-hidden border border-neutral-200 p-0 bg-neutral-50 cursor-pointer hover:opacity-90"
                          aria-label="View review photo"
                        >
                          <img
                            src={photoUrl}
                            alt={`Customer review by ${rev.author}`}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-neutral-100 flex items-center justify-between gap-2 text-[10px] font-display uppercase tracking-wider text-neutral-500">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-7 h-7 rounded-full bg-[#FAF8F5] border border-[#E7E0D6] text-[#1C1917] font-bold flex items-center justify-center shrink-0 text-[10px]">
                      {initials || 'CR'}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate">
                        <span className="font-semibold text-neutral-900">{rev.author}</span>
                        {rev.verified && (
                          <span className="ml-1.5 text-emerald-700">✓ Verified</span>
                        )}
                      </div>
                      <div className="text-[9px] text-neutral-400 mt-0.5 truncate">
                        Size: {rev.sizePurchased} · {rev.fit}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setHelpfulVotes((prev) => ({...prev, [rev.id]: !prev[rev.id]}))
                    }
                    className={`px-2.5 py-1 rounded-full border text-[9px] cursor-pointer transition-colors shrink-0 ${
                      voted
                        ? 'bg-[#1C1917] text-white border-[#1C1917]'
                        : 'bg-neutral-50 text-neutral-600 border-neutral-200 hover:border-neutral-900'
                    }`}
                  >
                    Helpful ({rev.helpfulCount + (voted ? 1 : 0)})
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Photo Lightbox */}
      {lightboxPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Customer review photo"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <button
            type="button"
            aria-label="Close photo preview"
            onClick={() => setLightboxPhoto(null)}
            className="absolute inset-0 w-full h-full bg-transparent border-0 cursor-pointer"
          />
          <div className="relative z-10 max-w-lg w-full bg-white rounded-2xl overflow-hidden shadow-2xl">
            <button
              type="button"
              onClick={() => setLightboxPhoto(null)}
              aria-label="Close photo preview"
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/75 text-white border-0 cursor-pointer flex items-center justify-center text-base"
            >
              ×
            </button>
            <img
              src={lightboxPhoto}
              alt="Customer review"
              className="w-full max-h-[80vh] object-contain bg-neutral-950"
            />
          </div>
        </div>
      )}
    </section>
  );
}
