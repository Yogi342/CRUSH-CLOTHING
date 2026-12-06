import {Suspense} from 'react';
import {Await, NavLink, useAsyncValue} from 'react-router';
import {useOptimisticCart} from '@shopify/hydrogen';
import type {CartApiQueryFragment} from 'storefrontapi.generated';
import {useAside} from '~/components/Aside';

interface MobileBottomNavProps {
  cart: Promise<CartApiQueryFragment | null>;
  isLoggedIn: Promise<boolean>;
  customerName?: string | null;
}

/**
 * Sticky bottom navigation bar for mobile viewports (< md).
 * Gives shoppers one-thumb access to Home, Catalog, Search, Account, and Bag.
 */
export function MobileBottomNav({
  cart,
  isLoggedIn,
  customerName,
}: MobileBottomNavProps) {
  const {open, type: asideType} = useAside();

  const itemClass = (isActive: boolean) =>
    `flex-1 flex flex-col items-center justify-center gap-1 py-2 min-h-[54px] text-[10px] font-display tracking-[0.14em] uppercase no-underline transition-colors ${
      isActive ? 'text-[#1C1917] font-semibold' : 'text-[#78716C] hover:text-[#1C1917]'
    }`;

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-xl border-t border-[#E7E0D6] shadow-[0_-6px_24px_rgba(28,25,23,0.08)] pb-[max(0.25rem,env(safe-area-inset-bottom))]"
    >
      <div className="flex items-stretch justify-around max-w-lg mx-auto px-1">
        <NavLink to="/" end className={({isActive}) => itemClass(isActive)}>
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            aria-hidden="true"
            className="w-[18px] h-[18px]"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M2.25 12l8.954-8.955a1.125 1.125 0 011.592 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75"
            />
          </svg>
          <span>Home</span>
        </NavLink>

        <NavLink to="/collections/all" className={({isActive}) => itemClass(isActive)}>
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            aria-hidden="true"
            className="w-[18px] h-[18px]"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z"
            />
          </svg>
          <span>Shop</span>
        </NavLink>

        <button
          type="button"
          onClick={() => open('search')}
          aria-label="Search catalog"
          className={`${itemClass(asideType === 'search')} bg-transparent border-0 cursor-pointer`}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            aria-hidden="true"
            className="w-[18px] h-[18px]"
          >
            <circle cx="11" cy="11" r="7" />
            <line x1="16" y1="16" x2="21" y2="21" />
          </svg>
          <span>Search</span>
        </button>

        <NavLink to="/account" className={({isActive}) => itemClass(isActive)}>
          <div className="relative">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              aria-hidden="true"
              className="w-[18px] h-[18px]"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"
              />
            </svg>
            <Suspense fallback={null}>
              <Await resolve={isLoggedIn}>
                {(loggedIn) =>
                  loggedIn ? (
                    <span
                      className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white"
                      aria-hidden="true"
                    />
                  ) : null
                }
              </Await>
            </Suspense>
          </div>
          <Suspense fallback={<span>Account</span>}>
            <Await resolve={isLoggedIn}>
              {(loggedIn) => (
                <span className="max-w-[68px] truncate">
                  {loggedIn ? customerName || 'Account' : 'Sign In'}
                </span>
              )}
            </Await>
          </Suspense>
        </NavLink>

        <button
          type="button"
          onClick={() => open('cart')}
          aria-label="Open shopping bag"
          className={`${itemClass(asideType === 'cart')} bg-transparent border-0 cursor-pointer relative`}
        >
          <div className="relative">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              aria-hidden="true"
              className="w-[18px] h-[18px]"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25c-.669 0-1.189-.578-1.119-1.243l1.263-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z"
              />
            </svg>
            <Suspense fallback={null}>
              <Await resolve={cart}>
                <MobileCartCountPill />
              </Await>
            </Suspense>
          </div>
          <span>Bag</span>
        </button>
      </div>
    </nav>
  );
}

function MobileCartCountPill() {
  const originalCart = useAsyncValue() as CartApiQueryFragment | null;
  const cart = useOptimisticCart(originalCart);
  const count = cart?.totalQuantity ?? 0;

  if (count <= 0) return null;

  return (
    <span className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-[#1C1917] text-white font-display text-[9px] font-bold flex items-center justify-center ring-2 ring-white">
      {count}
    </span>
  );
}
