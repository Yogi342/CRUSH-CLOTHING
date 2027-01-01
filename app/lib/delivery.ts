export type SupportedDeliveryCountry = 'US' | 'GB' | 'CA';

export interface CountryDeliveryProfile {
  code: SupportedDeliveryCountry;
  label: string;
  flagLabel: string;
  dispatchBusinessDays: [number, number];
  transitBusinessDays: [number, number];
  totalBusinessDays: [number, number];
  trackedNote: string;
  shippingRateNote: string;
  postalLabel: string;
  postalPlaceholder: string;
  postalPattern: RegExp;
  postalExample: string;
}

/**
 * Source-of-truth delivery profiles aligned with Shopify shipping configuration
 * (7–10 business days standard delivery; exact rates calculated at checkout
 * based on delivery address and order weight).
 */
export const DELIVERY_PROFILES: Record<SupportedDeliveryCountry, CountryDeliveryProfile> = {
  US: {
    code: 'US',
    label: 'United States',
    flagLabel: 'US',
    dispatchBusinessDays: [1, 3],
    transitBusinessDays: [5, 7],
    totalBusinessDays: [7, 10],
    trackedNote: 'Tracked standard shipping — tracking link emailed upon dispatch.',
    shippingRateNote:
      'Exact shipping cost is calculated at checkout based on your delivery address and order weight before payment.',
    postalLabel: 'ZIP Code',
    postalPlaceholder: 'e.g. 10001',
    postalPattern: /^\d{5}(-\d{4})?$/,
    postalExample: '5-digit US ZIP (e.g. 10001)',
  },
  CA: {
    code: 'CA',
    label: 'Canada',
    flagLabel: 'CA',
    dispatchBusinessDays: [1, 3],
    transitBusinessDays: [6, 9],
    totalBusinessDays: [7, 12],
    trackedNote: 'Tracked international shipping — tracking link emailed upon dispatch.',
    shippingRateNote:
      'Shipping rates and any applicable duties are calculated at checkout based on your delivery address and order weight.',
    postalLabel: 'Postal Code',
    postalPlaceholder: 'e.g. M5V 2T6',
    postalPattern: /^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/,
    postalExample: 'Canadian postal code (e.g. M5V 2T6)',
  },
  GB: {
    code: 'GB',
    label: 'United Kingdom',
    flagLabel: 'UK',
    dispatchBusinessDays: [1, 3],
    transitBusinessDays: [6, 9],
    totalBusinessDays: [7, 12],
    trackedNote: 'Tracked international shipping — tracking link emailed upon dispatch.',
    shippingRateNote:
      'Shipping rates are calculated at checkout based on your UK delivery address and order weight before payment.',
    postalLabel: 'Postcode',
    postalPlaceholder: 'e.g. SW1A 1AA',
    postalPattern: /^[A-Za-z]{1,2}\d[A-Za-z\d]?\s?\d[A-Za-z]{2}$/,
    postalExample: 'UK postcode (e.g. SW1A 1AA)',
  },
};

function isUsFederalHoliday(date: Date): boolean {
  const month = date.getMonth() + 1;
  const day = date.getDate();
  // Fixed major US dispatch holidays (New Year's Day, Independence Day, Christmas Day)
  if ((month === 1 && day === 1) || (month === 7 && day === 4) || (month === 12 && day === 25)) {
    return true;
  }
  return false;
}

export function addBusinessDays(startDate: Date, businessDays: number): Date {
  const result = new Date(startDate.getTime());
  let remaining = Math.max(0, Math.round(businessDays));
  while (remaining > 0) {
    result.setDate(result.getDate() + 1);
    const dayOfWeek = result.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6 && !isUsFederalHoliday(result)) {
      remaining -= 1;
    }
  }
  return result;
}

export function formatShortDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function getEstimatedDeliveryRange(
  country: SupportedDeliveryCountry,
  now: Date = new Date(),
  overrideDays?: [number, number] | null,
): {
  profile: CountryDeliveryProfile;
  minDateLabel: string;
  maxDateLabel: string;
  dispatchLabel: string;
  transitLabel: string;
  totalDaysLabel: string;
} {
  const profile = DELIVERY_PROFILES[country] || DELIVERY_PROFILES.US;
  const [minDays, maxDays] =
    overrideDays && overrideDays[0] > 0 && overrideDays[1] >= overrideDays[0]
      ? overrideDays
      : profile.totalBusinessDays;

  const minDate = addBusinessDays(now, minDays);
  const maxDate = addBusinessDays(now, maxDays);

  return {
    profile,
    minDateLabel: formatShortDate(minDate),
    maxDateLabel: formatShortDate(maxDate),
    dispatchLabel: `${profile.dispatchBusinessDays[0]}–${profile.dispatchBusinessDays[1]} business days`,
    transitLabel: `${profile.transitBusinessDays[0]}–${profile.transitBusinessDays[1]} business days`,
    totalDaysLabel: `${minDays}–${maxDays} business days`,
  };
}

export function normalizeSupportedCountry(countryCode?: string | null): SupportedDeliveryCountry {
  const upper = (countryCode || '').toUpperCase();
  if (upper === 'GB' || upper === 'UK') return 'GB';
  if (upper === 'CA') return 'CA';
  return 'US';
}
