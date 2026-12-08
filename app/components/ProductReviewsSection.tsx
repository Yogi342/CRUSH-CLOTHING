import {useEffect, useMemo, useState, type FormEvent} from 'react';
import {extractProductLength} from '~/lib/catalog';

interface ReviewEntry {
  id: string;
  author: string;
  rating: number;
  fit: 'Runs Small' | 'True to Size' | 'Runs Large';
  sizePurchased: string;
  title: string;
  body: string;
  date: string;
  helpfulCount: number;
  verified: boolean;
}

const DEFAULT_REVIEWS: ReviewEntry[] = [
  {
    id: 'rev-1',
    author: 'Elena M.',
    rating: 5,
    fit: 'True to Size',
    sizePurchased: 'S',
    title: 'Flattering drape & true-to-size tailoring',
    body: 'Ordered my usual size S and the silhouette sits cleanly at the waist without pulling. Fabric feels substantial and held up beautifully through an evening event.',
    date: '2 weeks ago',
    helpfulCount: 14,
    verified: true,
  },
  {
    id: 'rev-2',
    author: 'Camille R.',
    rating: 5,
    fit: 'True to Size',
    sizePurchased: 'M',
    title: 'Color matches the studio photos',
    body: 'Followed the Size Advisor measurements and went with M. Length was spot-on with heels and the stitching looks very neat.',
    date: '3 weeks ago',
    helpfulCount: 9,
    verified: true,
  },
  {
    id: 'rev-3',
    author: 'Sophia K.',
    rating: 4,
    fit: 'Runs Small',
    sizePurchased: 'L',
    title: 'Structured feel — size up if between sizes',
    body: 'Gorgeous cut and very photogenic. There is minimal stretch in the bodice so sizing up gave me the relaxed drape I wanted.',
    date: '1 month ago',
    helpfulCount: 11,
    verified: true,
  },
];

export function ProductReviewsSection({
  productHandle,
  productTitle,
  descriptionText,
  availableSizes,
}: {
  productHandle: string;
  productTitle: string;
  descriptionText: string;
  availableSizes: string[];
}) {
  const storageKey = `crush_reviews_${productHandle}`;
  const [customReviews, setCustomReviews] = useState<ReviewEntry[]>([]);
  const [helpfulVotes, setHelpfulVotes] = useState<Record<string, boolean>>({});
  const [filterMode, setFilterMode] = useState<'all' | '5-star' | 'true-fit'>('all');
  const [showWriteForm, setShowWriteForm] = useState(false);

  // Form state
  const [author, setAuthor] = useState('');
  const [rating, setRating] = useState(5);
  const [fit, setFit] = useState<'Runs Small' | 'True to Size' | 'Runs Large'>('True to Size');
  const [sizePurchased, setSizePurchased] = useState(availableSizes[0] || 'M');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [submittedNotice, setSubmittedNotice] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setCustomReviews(parsed as ReviewEntry[]);
      }
    } catch {
      // Ignore storage failures
    }
  }, [storageKey]);

  const allReviews = useMemo(
    () => [...customReviews, ...DEFAULT_REVIEWS],
    [customReviews],
  );

  const filteredReviews = useMemo(() => {
    if (filterMode === '5-star') return allReviews.filter((r) => r.rating === 5);
    if (filterMode === 'true-fit') return allReviews.filter((r) => r.fit === 'True to Size');
    return allReviews;
  }, [allReviews, filterMode]);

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

  const lengthLabel = extractProductLength({title: productTitle, tags: []}) || 'Standard Cut';

  const handleSubmitReview = (e: FormEvent) => {
    e.preventDefault();
    if (!author.trim() || !body.trim()) return;

    const entry: ReviewEntry = {
      id: `custom-${Date.now()}`,
      author: author.trim(),
      rating,
      fit,
      sizePurchased: sizePurchased || 'M',
      title: title.trim() || 'Atelier Fit Review',
      body: body.trim(),
      date: 'Just now',
      helpfulCount: 0,
      verified: false,
    };

    const next = [entry, ...customReviews];
    setCustomReviews(next);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Ignore storage failures
    }

    setAuthor('');
    setTitle('');
    setBody('');
    setShowWriteForm(false);
    setSubmittedNotice(true);
    setTimeout(() => setSubmittedNotice(false), 4000);
  };

  return (
    <section
      id="atelier-reviews"
      className="mt-16 pt-12 border-t border-neutral-200 scroll-mt-28"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <span className="font-display text-[10px] font-bold tracking-[0.25em] uppercase text-neutral-400 block mb-1">
            Verified Fit & Community Feedback
          </span>
          <h2 className="font-serif font-normal text-2xl sm:text-3xl text-neutral-900 m-0">
            Atelier Fit & Reviews
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setShowWriteForm((prev) => !prev)}
          className="self-start md:self-auto px-5 py-2.5 rounded-full border border-neutral-900 bg-white hover:bg-neutral-900 text-neutral-900 hover:text-white font-display text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
        >
          {showWriteForm ? 'Close Review Form' : '+ Write a Review'}
        </button>
      </div>

      {submittedNotice && (
        <div className="mb-6 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-body text-xs">
          Thank you — your fit review has been added for {productTitle}.
        </div>
      )}

      {/* Fit & Model Intelligence Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 rounded-2xl bg-[#FAF8F5] border border-[#E7E0D6] mb-8">
        <div className="lg:col-span-4 flex items-center gap-4 border-b lg:border-b-0 lg:border-r border-[#E7E0D6] pb-4 lg:pb-0 lg:pr-6">
          <div className="text-4xl font-serif text-[#1C1917] leading-none">
            {avgRating}
          </div>
          <div>
            <div className="text-amber-500 text-sm tracking-tight">★★★★★</div>
            <p className="font-display text-[10px] uppercase tracking-widest text-[#78716C] m-0 mt-1">
              Based on {allReviews.length} Fit Reviews
            </p>
          </div>
        </div>

        {/* Community Fit Scale */}
        <div className="lg:col-span-4 flex flex-col justify-center border-b lg:border-b-0 lg:border-r border-[#E7E0D6] pb-4 lg:pb-0 lg:pr-6">
          <span className="font-display text-[10px] font-bold uppercase tracking-[0.2em] text-[#78716C] mb-2">
            Customer Fit Consensus
          </span>
          <div className="relative h-2 rounded-full bg-[#E7E0D6] mb-2">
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

        {/* Model & Stretch Reference */}
        <div className="lg:col-span-4 grid grid-cols-2 gap-3 text-xs">
          <div>
            <span className="font-display text-[9px] uppercase tracking-widest text-[#78716C] block">
              Fabric Give
            </span>
            <span className="font-display text-xs font-semibold text-[#1C1917]">
              {stretchLabel}
            </span>
          </div>
          <div>
            <span className="font-display text-[9px] uppercase tracking-widest text-[#78716C] block">
              Silhouette
            </span>
            <span className="font-display text-xs font-semibold text-[#1C1917]">
              {lengthLabel}
            </span>
          </div>
          <div className="col-span-2 pt-1 border-t border-[#E7E0D6]/70">
            <span className="font-display text-[9px] uppercase tracking-widest text-[#78716C] block">
              Studio Model Reference
            </span>
            <span className="font-body text-xs text-[#1C1917]">
              5&apos;8&quot; · Bust 33&quot; · Waist 25&quot; — Wearing Size S
            </span>
          </div>
        </div>
      </div>

      {/* Write a Review Form */}
      {showWriteForm && (
        <form
          onSubmit={handleSubmitReview}
          className="mb-8 p-6 rounded-2xl border border-neutral-200 bg-white space-y-4 shadow-xs"
        >
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label htmlFor="review-author" className="font-display text-[10px] uppercase tracking-wider text-neutral-500 block mb-1">
                Your Name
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
              Fit & Fabric Notes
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
          <button type="submit" className="crush-btn crush-btn-primary">
            Submit Review →
          </button>
        </form>
      )}

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2 mb-6">
        {[
          {id: 'all', label: `All (${allReviews.length})`},
          {id: '5-star', label: '5 Stars Only'},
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
      </div>

      {/* Reviews Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {filteredReviews.map((rev) => {
          const voted = Boolean(helpfulVotes[rev.id]);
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
              </div>

              <div className="pt-3 border-t border-neutral-100 flex items-center justify-between gap-2 text-[10px] font-display uppercase tracking-wider text-neutral-500">
                <div>
                  <span className="font-semibold text-neutral-900">{rev.author}</span>
                  {rev.verified && (
                    <span className="ml-1.5 text-emerald-700">✓ Verified</span>
                  )}
                  <div className="text-[9px] text-neutral-400 mt-0.5">
                    Size: {rev.sizePurchased} · {rev.fit}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setHelpfulVotes((prev) => ({...prev, [rev.id]: !prev[rev.id]}))
                  }
                  className={`px-2.5 py-1 rounded-full border text-[9px] cursor-pointer transition-colors ${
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
    </section>
  );
}
