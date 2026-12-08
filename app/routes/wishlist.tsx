import {useEffect, useState} from 'react';
import {Link, useFetcher, useLoaderData} from 'react-router';
import type {Route} from './+types/wishlist';
import {ProductItem} from '~/components/ProductItem';
import {
  readWishlistHandles,
  removeWishlistHandle,
  WISHLIST_UPDATED_EVENT,
  writeWishlistHandles,
} from '~/lib/wishlist';

export const meta: Route.MetaFunction = () => [
  {title: 'CRUSH CLOTHING | Saved Pieces'},
  {
    name: 'description',
    content: 'View and shop your saved CRUSH CLOTHING wardrobe pieces.',
  },
  {name: 'robots', content: 'noindex, nofollow'},
];

export async function loader({context}: Route.LoaderArgs) {
  const {session} = context;
  const customUser = session?.get('customUser') as
    | {email?: string; firstName?: string}
    | undefined;
  const isLoggedIn = Boolean(session?.get('isDemoClient') || customUser);
  const wishlistUserKey =
    customUser?.email?.toLowerCase() ||
    (session?.get('isDemoClient') ? 'demo-client' : null);

  return {
    isLoggedIn,
    wishlistUserKey,
    customerName: customUser?.firstName || null,
  };
}

export default function WishlistPage() {
  const {isLoggedIn, wishlistUserKey, customerName} =
    useLoaderData<typeof loader>();
  const fetcher = useFetcher<{products: any[]}>();
  const [savedHandles, setSavedHandles] = useState<string[]>([]);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (!isLoggedIn || !wishlistUserKey) {
      setSavedHandles([]);
      setInitialized(true);
      return;
    }

    const syncFromStorage = () => {
      const handles = readWishlistHandles(wishlistUserKey);
      setSavedHandles(handles);
      setInitialized(true);
      if (handles.length > 0) {
        void fetcher.load(
          `/api/wishlist?handles=${encodeURIComponent(handles.join(','))}`,
        );
      }
    };

    syncFromStorage();
    window.addEventListener(WISHLIST_UPDATED_EVENT, syncFromStorage);
    return () => {
      window.removeEventListener(WISHLIST_UPDATED_EVENT, syncFromStorage);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoggedIn, wishlistUserKey]);

  const handleRemove = (handle: string) => {
    if (!wishlistUserKey) return;
    const next = removeWishlistHandle(wishlistUserKey, handle);
    setSavedHandles(next);
  };

  const handleClearAll = () => {
    if (!wishlistUserKey) return;
    writeWishlistHandles(wishlistUserKey, []);
    setSavedHandles([]);
  };

  const products = (fetcher.data?.products || []).filter((p) =>
    savedHandles.includes(p.handle),
  );

  return (
    <div className="bg-[var(--color-ivory)] text-[var(--color-ink)] min-h-screen">
      {/* Header */}
      <section className="border-b border-[var(--color-stone)] py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2">
            <span className="font-display text-[10px] font-semibold tracking-[0.25em] text-[#78716C] uppercase block">
              Personal Wardrobe · Saved Pieces
            </span>
            <h1 className="font-editorial font-bold text-3xl sm:text-5xl tracking-tight text-[#1C1917] m-0">
              {customerName ? `${customerName}'s Saved Pieces` : 'Your Saved Pieces'}
            </h1>
            <p className="font-body text-sm text-neutral-600 max-w-xl m-0">
              Sign in to keep your favorite silhouettes saved to your account and ready for quick checkout.
            </p>
          </div>
          {isLoggedIn && savedHandles.length > 0 && (
            <div className="flex items-center gap-4">
              <span className="font-display text-xs uppercase tracking-widest text-neutral-500">
                {savedHandles.length} {savedHandles.length === 1 ? 'Piece' : 'Pieces'}
              </span>
              <button
                type="button"
                onClick={handleClearAll}
                className="font-display text-xs uppercase tracking-wider text-neutral-600 hover:text-black underline bg-transparent border-0 cursor-pointer"
              >
                Clear All
              </button>
            </div>
          )}
        </div>
      </section>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        {!isLoggedIn ? (
          <div className="max-w-lg mx-auto text-center p-8 sm:p-12 rounded-3xl bg-white border border-[#E7E0D6] shadow-xs space-y-5">
            <div className="w-12 h-12 mx-auto rounded-full bg-[#FAF8F5] border border-[#E7E0D6] flex items-center justify-center text-xl">
              ♡
            </div>
            <div className="space-y-2">
              <h2 className="font-serif font-normal text-2xl sm:text-3xl text-[#1C1917] m-0">
                Sign In to Save Pieces
              </h2>
              <p className="font-body text-sm text-neutral-600 leading-relaxed m-0">
                An Atelier account is required to save products and view your wishlist. Sign in or create a free account in seconds.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <Link
                to="/account?tab=login"
                className="crush-btn crush-btn-primary w-full sm:w-auto"
              >
                Sign In / Create Account →
              </Link>
              <Link
                to="/collections/all"
                className="crush-btn crush-btn-secondary w-full sm:w-auto"
              >
                Continue Browsing
              </Link>
            </div>
          </div>
        ) : !initialized || (savedHandles.length > 0 && fetcher.state === 'loading' && products.length === 0) ? (
          <div className="py-20 text-center font-display text-xs uppercase tracking-widest text-neutral-500">
            Loading your saved pieces...
          </div>
        ) : savedHandles.length === 0 ? (
          <div className="max-w-lg mx-auto text-center p-8 sm:p-12 rounded-3xl bg-white border border-[#E7E0D6] space-y-5">
            <h2 className="font-serif font-normal text-2xl text-[#1C1917] m-0">
              No Saved Pieces Yet
            </h2>
            <p className="font-body text-sm text-neutral-600 m-0">
              Tap the heart icon on any dress, co-ord set, or top to save it here for later.
            </p>
            <Link to="/collections/all" className="crush-btn crush-btn-primary">
              Explore Collection →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8">
            {products.map((product) => (
              <div key={product.id} className="flex flex-col gap-2">
                <ProductItem product={product} />
                <button
                  type="button"
                  onClick={() => handleRemove(product.handle)}
                  className="self-start font-display text-[10px] uppercase tracking-wider text-neutral-500 hover:text-black underline bg-transparent border-0 p-0 cursor-pointer"
                >
                  Remove from Saved
                </button>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
