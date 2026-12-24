import {useEffect, useState} from 'react';
import {Link, useLoaderData} from 'react-router';
import type {Route} from './+types/wishlist';
import {ProductItem} from '~/components/ProductItem';
import {
  mergeGuestWishlistIntoUser,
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
  const activeWishlistKey = wishlistUserKey || 'guest';
  const [loadedProducts, setLoadedProducts] = useState<any[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [savedHandles, setSavedHandles] = useState<string[]>([]);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const syncFromStorage = async () => {
      if (isLoggedIn && wishlistUserKey) {
        mergeGuestWishlistIntoUser(wishlistUserKey);
      }
      const handles = readWishlistHandles(activeWishlistKey);
      if (cancelled) return;
      setSavedHandles(handles);
      setInitialized(true);

      if (handles.length === 0) {
        setLoadedProducts([]);
        return;
      }

      setIsLoadingProducts(true);
      try {
        const res = await fetch(
          `/api/wishlist?handles=${encodeURIComponent(handles.join(','))}`,
        );
        if (!res.ok) return;
        const json = (await res.json()) as {products?: any[]};
        if (!cancelled) {
          setLoadedProducts(Array.isArray(json?.products) ? json.products : []);
        }
      } catch {
        // Keep current loaded products on transient network error
      } finally {
        if (!cancelled) setIsLoadingProducts(false);
      }
    };

    void syncFromStorage();
    const handleEvent = () => {
      void syncFromStorage();
    };
    window.addEventListener(WISHLIST_UPDATED_EVENT, handleEvent);
    return () => {
      cancelled = true;
      window.removeEventListener(WISHLIST_UPDATED_EVENT, handleEvent);
    };
  }, [isLoggedIn, wishlistUserKey, activeWishlistKey]);

  const handleRemove = (handle: string) => {
    const next = removeWishlistHandle(activeWishlistKey, handle);
    setSavedHandles(next);
  };

  const handleClearAll = () => {
    writeWishlistHandles(activeWishlistKey, []);
    setSavedHandles([]);
    setLoadedProducts([]);
  };

  const products = loadedProducts.filter((p) =>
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
          {savedHandles.length > 0 && (
            <div className="flex flex-wrap items-center gap-4">
              {!isLoggedIn && (
                <Link
                  to="/account?tab=login"
                  className="font-display text-[11px] uppercase tracking-wider text-neutral-600 hover:text-black underline"
                >
                  Sign in to sync across devices
                </Link>
              )}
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
        {!initialized || (savedHandles.length > 0 && isLoadingProducts && products.length === 0) ? (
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
