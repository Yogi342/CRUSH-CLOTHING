import {Link} from 'react-router';

export interface ProductMetafieldDetails {
  modelHeight?: string | null;
  modelSize?: string | null;
  material?: string | null;
  careInstructions?: string | null;
  fitNotes?: string | null;
  origin?: string | null;
  packagingImageUrl?: string | null;
}

export function ProductTrustDetails({
  details,
}: {
  details: ProductMetafieldDetails;
}) {
  const rows: Array<{label: string; value: string}> = [];

  if (details.modelHeight || details.modelSize) {
    const modelParts = [
      details.modelHeight ? `Height: ${details.modelHeight}` : null,
      details.modelSize ? `Wearing size ${details.modelSize}` : null,
    ].filter(Boolean);
    if (modelParts.length > 0) {
      rows.push({label: 'Model Info', value: modelParts.join(' · ')});
    }
  }
  if (details.fitNotes) rows.push({label: 'Fit Notes', value: details.fitNotes});
  if (details.material) rows.push({label: 'Material', value: details.material});
  if (details.careInstructions) {
    rows.push({label: 'Care', value: details.careInstructions});
  }
  if (details.origin) rows.push({label: 'Origin', value: details.origin});

  return (
    <div className="space-y-3">
      {rows.length > 0 && (
        <div className="rounded-2xl border border-[#E7E0D6] bg-[#FAF8F5] p-4 space-y-2">
          <span className="font-display text-[10px] font-bold uppercase tracking-[0.2em] text-[#78716C] block">
            Verified Product Details
          </span>
          <dl className="m-0 space-y-1.5 text-xs">
            {rows.map((row) => (
              <div key={row.label} className="flex flex-wrap justify-between gap-2">
                <dt className="font-display uppercase tracking-wider text-[#78716C]">
                  {row.label}
                </dt>
                <dd className="font-body font-medium text-[#1C1917] m-0 text-right">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
          {details.packagingImageUrl && (
            <div className="pt-2 border-t border-[#E7E0D6]">
              <img
                src={details.packagingImageUrl}
                alt="CRUSH CLOTHING garment packaging"
                loading="lazy"
                className="w-full max-h-40 object-cover rounded-xl"
              />
            </div>
          )}
        </div>
      )}

      <div className="rounded-2xl border border-[#E7E0D6] bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-[#1C1917]">
          <span aria-hidden="true">🔒</span>
          <span className="font-body">
            Encrypted Shopify Checkout ·{' '}
            <a
              href="mailto:hello@crushclothing.co"
              className="underline underline-offset-4 text-[#1C1917]"
            >
              hello@crushclothing.co
            </a>
          </span>
        </div>
        <Link
          to="/contact"
          className="font-display text-[10px] font-semibold uppercase tracking-[0.14em] text-[#78716C] hover:text-[#1C1917] no-underline"
        >
          Customer Support →
        </Link>
      </div>
    </div>
  );
}
