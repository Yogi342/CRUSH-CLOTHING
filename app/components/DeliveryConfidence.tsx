import {useEffect, useState} from 'react';
import {Link} from 'react-router';
import {
  DELIVERY_PROFILES,
  getEstimatedDeliveryRange,
  normalizeSupportedCountry,
  type SupportedDeliveryCountry,
} from '~/lib/delivery';
import {trackGA4Interaction} from '~/lib/ga4';
import {trackClarityEvent} from '~/lib/clarity';

export function DeliveryConfidence({
  initialCountry = 'US',
  fulfillmentNote,
  productHandle,
}: {
  initialCountry?: string;
  fulfillmentNote?: string | null;
  productHandle?: string;
}) {
  const [country, setCountry] = useState<SupportedDeliveryCountry>(() =>
    normalizeSupportedCountry(initialCountry),
  );
  const [showEstimator, setShowEstimator] = useState(false);
  const [postalInput, setPostalInput] = useState('');
  const [postalStatus, setPostalStatus] = useState<'idle' | 'valid' | 'invalid'>('idle');
  const [referenceDate, setReferenceDate] = useState<Date | null>(null);

  useEffect(() => {
    setReferenceDate(new Date());
  }, []);

  const estimate = referenceDate
    ? getEstimatedDeliveryRange(country, referenceDate)
    : null;

  const handleCountryChange = (nextCountry: SupportedDeliveryCountry) => {
    setCountry(nextCountry);
    setPostalInput('');
    setPostalStatus('idle');
    trackGA4Interaction('shipping_estimate_viewed', {
      country: nextCountry,
      product_handle: productHandle,
      action: 'country_change',
    });
    trackClarityEvent('shipping_estimate_viewed');
  };

  const handleToggleEstimator = () => {
    const next = !showEstimator;
    setShowEstimator(next);
    if (next) {
      trackGA4Interaction('shipping_estimate_viewed', {
        country,
        product_handle: productHandle,
        action: 'open_details',
      });
      trackClarityEvent('shipping_estimate_viewed');
    }
  };

  const handleCheckPostal = () => {
    const trimmed = postalInput.trim();
    if (!trimmed) {
      setPostalStatus('invalid');
      return;
    }
    const isValid = DELIVERY_PROFILES[country].postalPattern.test(trimmed);
    setPostalStatus(isValid ? 'valid' : 'invalid');
    if (isValid) {
      // Never forward postal code / PII to analytics
      trackGA4Interaction('shipping_estimate_viewed', {
        country,
        product_handle: productHandle,
        action: 'postal_checked',
      });
    }
  };

  return (
    <div className="rounded-2xl border border-[#E7E0D6] bg-[#FAF8F5] p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <span className="font-display text-[10px] font-bold uppercase tracking-[0.2em] text-[#78716C]">
              Estimated Delivery ({DELIVERY_PROFILES[country].flagLabel})
            </span>
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-display text-[9px] font-semibold uppercase tracking-wider text-emerald-800">
              Tracked
            </span>
          </div>
          <p className="font-body text-sm font-semibold text-[#1C1917] m-0">
            {estimate ? (
              <>
                Est. {estimate.minDateLabel} – {estimate.maxDateLabel}{' '}
                <span className="font-normal text-xs text-[#78716C]">
                  ({estimate.totalDaysLabel})
                </span>
              </>
            ) : (
              <>
                Est. {DELIVERY_PROFILES[country].totalBusinessDays[0]}–
                {DELIVERY_PROFILES[country].totalBusinessDays[1]} business days
              </>
            )}
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-full border border-[#E7E0D6] bg-white p-0.5">
          {(['US', 'CA', 'GB'] as SupportedDeliveryCountry[]).map((code) => {
            const active = country === code;
            return (
              <button
                key={code}
                type="button"
                onClick={() => handleCountryChange(code)}
                aria-pressed={active}
                className={`rounded-full px-2.5 py-1 font-display text-[10px] font-bold uppercase tracking-wider border-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#1C1917] text-white'
                    : 'bg-transparent text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {DELIVERY_PROFILES[code].flagLabel}
              </button>
            );
          })}
        </div>
      </div>

      <p className="font-body text-xs text-[#57534E] leading-relaxed m-0">
        {DELIVERY_PROFILES[country].shippingRateNote}
      </p>

      {fulfillmentNote && (
        <p className="font-body text-xs text-[#1C1917] bg-white/80 rounded-xl border border-[#E7E0D6] px-3 py-2 m-0">
          {fulfillmentNote}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <button
          type="button"
          onClick={handleToggleEstimator}
          aria-expanded={showEstimator}
          className="font-display text-[10px] font-semibold uppercase tracking-[0.14em] text-[#1C1917] underline underline-offset-4 bg-transparent border-0 p-0 cursor-pointer hover:opacity-75"
        >
          {showEstimator
            ? 'Hide dispatch & ZIP estimator'
            : `Check ${DELIVERY_PROFILES[country].postalLabel} & dispatch breakdown`}
        </button>

        <Link
          to="/policies/shipping-policy"
          className="font-display text-[10px] font-semibold uppercase tracking-[0.14em] text-[#78716C] hover:text-[#1C1917] no-underline"
        >
          Shipping Policy →
        </Link>
      </div>

      {showEstimator && (
        <div className="pt-2 border-t border-[#E7E0D6] space-y-3">
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-xl bg-white border border-[#E7E0D6] p-2.5">
              <span className="font-display text-[9px] font-bold uppercase tracking-wider text-[#78716C] block">
                Order Processing
              </span>
              <span className="font-body font-semibold text-[#1C1917]">
                {estimate?.dispatchLabel || 'Queued after payment verification'}
              </span>
            </div>
            <div className="rounded-xl bg-white border border-[#E7E0D6] p-2.5">
              <span className="font-display text-[9px] font-bold uppercase tracking-wider text-[#78716C] block">
                Carrier Transit
              </span>
              <span className="font-body font-semibold text-[#1C1917]">
                {estimate?.transitLabel ||
                  `${DELIVERY_PROFILES[country].totalBusinessDays[0]}–${DELIVERY_PROFILES[country].totalBusinessDays[1]} business days total`}
              </span>
            </div>
          </div>

          <p className="font-body text-[11px] text-[#57534E] leading-relaxed m-0">
            {DELIVERY_PROFILES[country].trackedNote} Estimates exclude weekends and public holidays and are not guaranteed delivery dates.
          </p>

          <div className="space-y-1.5">
            <label
              htmlFor={`postal-check-${productHandle || 'pdp'}`}
              className="font-display text-[10px] font-semibold uppercase tracking-wider text-[#57534E] block"
            >
              Check {DELIVERY_PROFILES[country].label} {DELIVERY_PROFILES[country].postalLabel}
            </label>
            <div className="flex items-center gap-2">
              <input
                id={`postal-check-${productHandle || 'pdp'}`}
                type="text"
                value={postalInput}
                onChange={(e) => {
                  setPostalInput(e.target.value);
                  if (postalStatus !== 'idle') setPostalStatus('idle');
                }}
                placeholder={DELIVERY_PROFILES[country].postalPlaceholder}
                className="flex-1 min-w-0 rounded-full border border-[#E7E0D6] bg-white px-3.5 py-2 font-body text-xs text-[#1C1917] outline-none focus:border-[#1C1917]"
              />
              <button
                type="button"
                onClick={handleCheckPostal}
                className="shrink-0 rounded-full bg-[#1C1917] px-4 py-2 font-display text-[10px] font-semibold uppercase tracking-wider text-white border-0 cursor-pointer hover:bg-neutral-800"
              >
                Estimate
              </button>
            </div>
            {postalStatus === 'valid' && estimate && (
              <p className="font-body text-[11px] text-emerald-800 m-0">
                ✓ Standard tracked delivery to {estimate.profile.label} ({postalInput.trim().toUpperCase()}): estimated{' '}
                <strong>
                  {estimate.minDateLabel} – {estimate.maxDateLabel}
                </strong>
                . Final shipping cost is shown at checkout based on weight.
              </p>
            )}
            {postalStatus === 'invalid' && (
              <p className="font-body text-[11px] text-amber-800 m-0">
                Please enter a valid {DELIVERY_PROFILES[country].postalExample}.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
