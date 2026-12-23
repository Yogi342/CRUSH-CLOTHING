import {Await, Link, useNavigation} from 'react-router';
import {Suspense, useId} from 'react';
import type {
  CartApiQueryFragment,
  FooterQuery,
  HeaderQuery,
} from 'storefrontapi.generated';
import {Aside, useAside} from '~/components/Aside';
import {Footer} from '~/components/Footer';
import {Header, HeaderMenu} from '~/components/Header';
import {CartMain} from '~/components/CartMain';
import {MobileBottomNav} from '~/components/MobileBottomNav';
import {
  SEARCH_ENDPOINT,
  SearchFormPredictive,
} from '~/components/SearchFormPredictive';
import {SearchResultsPredictive} from '~/components/SearchResultsPredictive';

interface PageLayoutProps {
  cart: Promise<CartApiQueryFragment | null>;
  footer: Promise<FooterQuery | null>;
  header: HeaderQuery;
  isLoggedIn: Promise<boolean>;
  customerName?: string | null;
  publicStoreDomain: string;
  children?: React.ReactNode;
}

export function PageLayout({
  cart,
  children = null,
  footer,
  header,
  isLoggedIn,
  customerName,
  publicStoreDomain,
}: PageLayoutProps) {
  const navigation = useNavigation();
  const isNavigating = navigation.state !== 'idle';

  return (
    <Aside.Provider>
      {isNavigating && (
        <div
          className="crush-nav-progress"
          role="progressbar"
          aria-label="Loading page"
          aria-valuetext="Loading"
        >
          <div className="crush-nav-progress__bar" />
        </div>
      )}
      <CartAside cart={cart} />
      <SearchAside />
      <MobileMenuAside
        header={header}
        publicStoreDomain={publicStoreDomain}
        isLoggedIn={isLoggedIn}
        customerName={customerName}
      />
      {header && (
        <Header
          header={header}
          cart={cart}
          isLoggedIn={isLoggedIn}
          customerName={customerName}
          publicStoreDomain={publicStoreDomain}
        />
      )}
      <main>{children}</main>
      <Footer
        footer={footer}
        header={header}
        publicStoreDomain={publicStoreDomain}
      />
      <MobileBottomNav
        cart={cart}
        isLoggedIn={isLoggedIn}
        customerName={customerName}
      />
    </Aside.Provider>
  );
}

function CartAside({cart}: {cart: PageLayoutProps['cart']}) {
  return (
    <Aside type="cart" heading="CART">
      <Suspense fallback={<p>Loading cart ...</p>}>
        <Await resolve={cart}>
          {(cart) => {
            return <CartMain cart={cart} layout="aside" />;
          }}
        </Await>
      </Suspense>
    </Aside>
  );
}

function SearchAside() {
  const queriesDatalistId = useId();
  const {close} = useAside();
  const quickSearches = [
    {label: 'Dresses', to: '/collections/dresses'},
    {label: 'Two-Piece Sets', to: '/collections/sets-co-ords'},
    {label: 'Party Wear', to: '/collections/party-wear'},
    {label: 'Tops & Knitwear', to: '/collections/tops'},
    {label: 'Denim', to: '/collections/denim-bottoms'},
    {label: 'New Arrivals', to: '/collections/new-arrivals'},
  ];

  return (
    <Aside type="search" heading="SEARCH CATALOG">
      <div className="predictive-search p-4 sm:p-5">
        <SearchFormPredictive>
          {({fetchResults, goToSearch, inputRef}) => (
            <div className="flex items-center gap-2 rounded-full border border-[var(--color-stone)] bg-[var(--color-ivory)] px-3.5 py-1.5 mb-6 focus-within:border-[var(--color-ink)] transition-colors">
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="shrink-0 opacity-60"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <input
                name="q"
                onChange={fetchResults}
                onFocus={fetchResults}
                placeholder="Search dresses, sets, tops..."
                ref={inputRef}
                type="search"
                list={queriesDatalistId}
                style={{backgroundColor: 'transparent'}}
                className="w-full !bg-transparent border-0 font-body text-sm text-[var(--color-ink)] placeholder:text-[var(--color-stone-dark)] outline-none py-1"
              />
              <button
                type="button"
                onClick={goToSearch}
                className="px-4 py-1.5 rounded-full bg-[#1C1917] hover:bg-neutral-800 text-white font-display text-[11px] font-semibold tracking-wider uppercase cursor-pointer active:scale-95 transition-all duration-200 shrink-0"
              >
                Find
              </button>
            </div>
          )}
        </SearchFormPredictive>

        <SearchResultsPredictive>
          {({items, total, term, state, closeSearch}) => {
            const {articles, collections, pages, products, queries} = items;

            if (state === 'loading' && term.current) {
              return (
                <div className="py-8 text-center text-xs font-display uppercase tracking-widest opacity-60">
                  Searching catalog...
                </div>
              );
            }

            if (!term.current) {
              return (
                <div className="space-y-4">
                  <p className="font-display text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--color-stone-dark)] m-0">
                    Popular Categories
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {quickSearches.map((item) => (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={close}
                        className="px-3.5 py-2 rounded-full border border-[var(--color-stone)] text-xs font-display uppercase tracking-wider text-[var(--color-ink)] no-underline hover:border-[var(--color-ink)] transition-colors"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                </div>
              );
            }

            if (!total) {
              return <SearchResultsPredictive.Empty term={term} />;
            }

            return (
              <>
                <SearchResultsPredictive.Queries
                  queries={queries}
                  queriesDatalistId={queriesDatalistId}
                />
                <SearchResultsPredictive.Products
                  products={products}
                  closeSearch={closeSearch}
                  term={term}
                />
                <SearchResultsPredictive.Collections
                  collections={collections}
                  closeSearch={closeSearch}
                  term={term}
                />
                <SearchResultsPredictive.Pages
                  pages={pages}
                  closeSearch={closeSearch}
                  term={term}
                />
                <SearchResultsPredictive.Articles
                  articles={articles}
                  closeSearch={closeSearch}
                  term={term}
                />
                {term.current && total ? (
                  <Link
                    onClick={closeSearch}
                    to={`${SEARCH_ENDPOINT}?q=${term.current}`}
                    className="inline-flex items-center gap-2 mt-4 font-display text-xs uppercase tracking-widest text-[var(--color-ink)] underline underline-offset-4"
                  >
                    <span>
                      View all results for &ldquo;{term.current}&rdquo; →
                    </span>
                  </Link>
                ) : null}
              </>
            );
          }}
        </SearchResultsPredictive>
      </div>
    </Aside>
  );
}

function MobileMenuAside({
  header,
  publicStoreDomain,
  isLoggedIn,
  customerName,
}: {
  header: PageLayoutProps['header'];
  publicStoreDomain: PageLayoutProps['publicStoreDomain'];
  isLoggedIn?: PageLayoutProps['isLoggedIn'];
  customerName?: string | null;
}) {
  return (
    <Aside type="mobile" heading="MENU">
      <HeaderMenu
        menu={header?.menu}
        viewport="mobile"
        primaryDomainUrl={header?.shop?.primaryDomain?.url || ''}
        publicStoreDomain={publicStoreDomain}
        isLoggedIn={isLoggedIn}
        customerName={customerName}
        featuredProducts={header?.featuredProducts}
      />
    </Aside>
  );
}
