import {Await, Link, useNavigation} from 'react-router';
import {Suspense, useId} from 'react';
import type {
  CartApiQueryFragment,
  FooterQuery,
  HeaderQuery,
} from 'storefrontapi.generated';
import {Aside} from '~/components/Aside';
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
  return (
    <Aside type="search" heading="SEARCH CATALOG">
      <div className="predictive-search p-4">
        <SearchFormPredictive>
          {({fetchResults, goToSearch, inputRef}) => (
            <div className="flex items-center gap-2 border-b border-[var(--color-ink)] pb-2 mb-6">
              <input
                name="q"
                onChange={fetchResults}
                onFocus={fetchResults}
                placeholder="Search dresses, blazers, tops..."
                ref={inputRef}
                type="search"
                list={queriesDatalistId}
                className="w-full bg-transparent font-body text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink)]/40 outline-none"
              />
              <button
                type="button"
                onClick={goToSearch}
                className="px-4 py-1.5 rounded-full bg-neutral-900 hover:bg-neutral-800 hover:shadow-sm active:scale-95 text-white font-display text-[11px] font-semibold tracking-wider uppercase cursor-pointer shadow-xs active:scale-95 transition-all duration-200 shrink-0"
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
              return <div>Loading...</div>;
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
                  >
                    <p>
                      View all results for <q>{term.current}</q>
                      &nbsp; →
                    </p>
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
