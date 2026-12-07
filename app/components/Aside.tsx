import {
  createContext,
  type Context,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {useId} from 'react';

type AsideType = 'search' | 'cart' | 'mobile' | 'closed';
type AsideContextValue = {
  type: AsideType;
  open: (mode: AsideType) => void;
  close: () => void;
};

/**
 * A side bar component with Overlay
 * @example
 * ```jsx
 * <Aside type="search" heading="SEARCH">
 *  <input type="search" />
 *  ...
 * </Aside>
 * ```
 */
export function Aside({
  children,
  heading,
  type,
}: {
  children?: React.ReactNode;
  type: AsideType;
  heading: React.ReactNode;
}) {
  const {type: activeType, close} = useAside();
  const expanded = type === activeType;
  const id = useId();
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);

  useEffect(() => {
    const abortController = new AbortController();

    if (expanded) {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';

      document.addEventListener(
        'keydown',
        function handler(event: KeyboardEvent) {
          if (event.key === 'Escape') {
            close();
          }
        },
        {signal: abortController.signal},
      );

      return () => {
        abortController.abort();
        document.body.style.overflow = prevOverflow;
      };
    }
    return () => abortController.abort();
  }, [close, expanded]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchEndX.current = null;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (touchStartX.current !== null && touchEndX.current !== null) {
      const deltaX = touchEndX.current - touchStartX.current;
      // Right-swipe gesture on slide-over drawer closes it smoothly on mobile
      if (deltaX > 65) {
        close();
      }
    }
    touchStartX.current = null;
    touchEndX.current = null;
  };

  return (
    <div
      aria-modal
      className={`overlay ${expanded ? 'expanded' : ''}`}
      style={!expanded ? {display: 'none', visibility: 'hidden', opacity: 0} : {display: 'block', visibility: 'visible', opacity: 1}}
      role="dialog"
      aria-labelledby={id}
    >
      <button type="button" className="close-outside" onClick={close} aria-label="Close modal dialog" />
      <aside
        data-aside-type={type}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <header className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-neutral-100 bg-white shrink-0">
          {type === 'mobile' ? (
            <div className="flex items-center">
              <img
                src="/images/crush-logo.png"
                alt="CRUSH CLOTHING"
                className="h-7 w-auto object-contain"
              />
            </div>
          ) : (
            <h3 id={id} className="font-display text-xs font-bold tracking-[0.2em] uppercase text-neutral-900 m-0">
              {heading}
            </h3>
          )}
          <button
            type="button"
            className="w-9 h-9 rounded-full flex items-center justify-center text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 active:bg-neutral-200 transition-all cursor-pointer font-light text-xl"
            onClick={close}
            aria-label="Close drawer"
          >
            ✕
          </button>
        </header>
        <main>{children}</main>
      </aside>
    </div>
  );
}

const DEFAULT_ASIDE_CONTEXT: AsideContextValue = {
  type: 'closed',
  open: () => {},
  close: () => {},
};

const ASIDE_CONTEXT_KEY = Symbol.for('crush.aside.context');

function getAsideContext(): Context<AsideContextValue> {
  const globalStore = globalThis as Record<
    symbol,
    Context<AsideContextValue> | undefined
  >;
  if (!globalStore[ASIDE_CONTEXT_KEY]) {
    globalStore[ASIDE_CONTEXT_KEY] = createContext<AsideContextValue>(
      DEFAULT_ASIDE_CONTEXT,
    );
  }
  return globalStore[ASIDE_CONTEXT_KEY];
}

const AsideContext = getAsideContext();

Aside.Provider = function AsideProvider({children}: {children: ReactNode}) {
  const [type, setType] = useState<AsideType>('closed');
  const open = useCallback((mode: AsideType) => setType(mode), []);
  const close = useCallback(() => setType('closed'), []);
  const value = useMemo(() => ({type, open, close}), [type, open, close]);

  return (
    <AsideContext.Provider value={value}>
      {children}
    </AsideContext.Provider>
  );
};

export function useAside() {
  return useContext(AsideContext) ?? DEFAULT_ASIDE_CONTEXT;
}
