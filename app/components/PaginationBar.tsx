import {useLocation} from 'react-router';

interface PaginationBarProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

/**
 * Responsive luxury pagination bar for desktop and mobile catalogs.
 */
export function PaginationBar({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
}: PaginationBarProps) {
  const {pathname, search} = useLocation();
  const pageHref = (page: number) => {
    const params = new URLSearchParams(search);
    if (page === 1) params.delete('page');
    else params.set('page', String(page));
    const query = params.toString();
    return query ? `${pathname}?${query}` : pathname;
  };
  if (totalPages <= 1) return null;

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  // Build compact page window around currentPage
  const pages: Array<number | 'ellipsis'> = [];
  for (let p = 1; p <= totalPages; p++) {
    if (
      p === 1 ||
      p === totalPages ||
      (p >= currentPage - 1 && p <= currentPage + 1)
    ) {
      pages.push(p);
    } else if (pages[pages.length - 1] !== 'ellipsis') {
      pages.push('ellipsis');
    }
  }

  const goTo = (page: number) => {
    if (page < 1 || page > totalPages || page === currentPage) return;
    onPageChange(page);
    if (typeof window !== 'undefined') {
      window.scrollTo({top: 0, behavior: 'smooth'});
    }
  };

  return (
    <nav
      aria-label="Catalog pagination"
      className="mt-12 sm:mt-16 pt-8 border-t border-[#E7E0D6] flex flex-col sm:flex-row items-center justify-between gap-4"
    >
      <p className="font-display text-xs uppercase tracking-widest text-[#78716C] m-0">
        Showing <span className="font-bold text-[#1C1917]">{startItem}–{endItem}</span> of{' '}
        <span className="font-bold text-[#1C1917]">{totalItems}</span> pieces
      </p>

      <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap justify-center">
        <button
          type="button"
          onClick={() => goTo(currentPage - 1)}
          disabled={currentPage <= 1}
          aria-label="Previous page"
          className="px-3.5 py-2 min-h-[40px] rounded-full border border-[#E7E0D6] bg-white text-[#1C1917] font-display text-xs font-semibold uppercase tracking-wider hover:border-[#1C1917] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          ← Prev
        </button>

        {pages.map((entry, idx) =>
          entry === 'ellipsis' ? (
            <span
              key={`ellipsis-after-${String(pages[idx - 1] ?? 'start')}`}
              className="px-2 text-xs font-display text-[#78716C] select-none"
            >
              …
            </span>
          ) : (
            <a
              key={entry}
              href={pageHref(entry)}
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
                event.preventDefault();
                goTo(entry);
              }}
              aria-current={entry === currentPage ? 'page' : undefined}
              className={`inline-flex items-center justify-center min-w-[40px] h-[40px] px-3 rounded-full font-display text-xs font-semibold border transition-colors cursor-pointer ${
                entry === currentPage
                  ? 'bg-[#1C1917] text-white border-[#1C1917] shadow-xs'
                  : 'bg-[#FAF8F5] text-[#1C1917] border-[#E7E0D6] hover:border-[#1C1917]'
              }`}
            >
              {entry}
            </a>
          ),
        )}

        <button
          type="button"
          onClick={() => goTo(currentPage + 1)}
          disabled={currentPage >= totalPages}
          aria-label="Next page"
          className="px-3.5 py-2 min-h-[40px] rounded-full border border-[#E7E0D6] bg-white text-[#1C1917] font-display text-xs font-semibold uppercase tracking-wider hover:border-[#1C1917] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          Next →
        </button>
      </div>
    </nav>
  );
}
