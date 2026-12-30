export interface DailyWearItemConfig {
  id: string;
  indexLabel: string;
  handle: string;
  color: string;
  dayLabel: string;
  moodLabel: string;
  stylingNote: string;
  swatchHex: string;
  imageOverride?: string;
}

export const DAILY_WEAR_ROUTE = '/daily-wear';

export const DAILY_WEAR_EDIT: DailyWearItemConfig[] = [
  {
    id: '01-avocado',
    indexLabel: '01',
    handle: 'lace-trim-v-neck-long-sleeve-slim-fit-t-shirt',
    color: 'Avocado Green',
    dayLabel: 'Monday',
    moodLabel: 'Morning Matcha',
    stylingNote: 'Soft lace trim elevates relaxed straight-leg denim in seconds.',
    swatchHex: '#7A8C56',
  },
  {
    id: '02-white',
    indexLabel: '02',
    handle: 'full-size-solid-color-long-sleeve-t-shirt-plus-size',
    color: 'White',
    dayLabel: 'Tuesday',
    moodLabel: 'Crisp Classic',
    stylingNote: 'The clean white long-sleeve your favorite jeans were made for.',
    swatchHex: '#F7F6F2',
  },
  {
    id: '03-mocha',
    indexLabel: '03',
    handle: 'johnny-collar-long-sleeve-t-shirt',
    color: 'Mocha',
    dayLabel: 'Wednesday',
    moodLabel: 'Espresso Hour',
    stylingNote: 'Warm mocha tailoring for effortless desk-to-dinner polish.',
    swatchHex: '#6F4E37',
  },
  {
    id: '04-apricot',
    indexLabel: '04',
    handle: 'ribbed-knit-cami-top',
    color: 'Apricot',
    dayLabel: 'Thursday',
    moodLabel: 'Golden Hour',
    stylingNote: 'Sun-warmed ribbed knit that glows against vintage wash denim.',
    swatchHex: '#E8C5A5',
  },
  {
    id: '05-off-white',
    indexLabel: '05',
    handle: 'lace-square-neck-crop-t-shirt',
    color: 'Off-white',
    dayLabel: 'Friday Day',
    moodLabel: 'Soft Romantic',
    stylingNote: 'Delicate square neckline designed for high-waisted jeans.',
    swatchHex: '#EFECE4',
  },
  {
    id: '06-khaki',
    indexLabel: '06',
    handle: 'polka-dot-tank-top',
    color: 'Khaki',
    dayLabel: 'Saturday',
    moodLabel: 'Weekend Market',
    stylingNote: 'Playful polka dots meet clean neutral tailoring.',
    swatchHex: '#B6A38A',
  },
  {
    id: '07-black',
    indexLabel: '07',
    handle: 'lace-trim-halter-neck-cami',
    color: 'Black',
    dayLabel: 'Saturday Night',
    moodLabel: 'After Dark',
    stylingNote: 'Sleek lace halter made for candlelit dinners & late plans.',
    swatchHex: '#181818',
    imageOverride: '/images/daily-wear-07-black.jpg',
  },
  {
    id: '08-moss',
    indexLabel: '08',
    handle: 'long-sleeve-sweetheart-neck-crop-t-shirt',
    color: 'Moss',
    dayLabel: 'Sunday',
    moodLabel: 'Olive Ease',
    stylingNote: 'Sculpted sweetheart neckline with quiet, grounded confidence.',
    swatchHex: '#5E6846',
  },
];

export function buildDailyWearProductUrl(handle: string, color: string): string {
  return `/products/${handle}?Color=${encodeURIComponent(color)}`;
}

export function matchColorVariant<
  T extends {
    id: string;
    availableForSale?: boolean;
    image?: {url: string; altText?: string | null} | null;
    price?: {amount: string; currencyCode: string};
    selectedOptions?: Array<{name: string; value: string}>;
  },
>(variants: T[] | undefined | null, targetColor: string): T | null {
  if (!variants || !variants.length) return null;
  const target = targetColor.trim().toLowerCase();

  const exactColorMatch = variants.find((v) =>
    v.selectedOptions?.some(
      (opt) =>
        /colou?r/i.test(opt.name) && opt.value.trim().toLowerCase() === target,
    ),
  );
  if (exactColorMatch) return exactColorMatch;

  const partialColorMatch = variants.find((v) =>
    v.selectedOptions?.some(
      (opt) =>
        /colou?r/i.test(opt.name) &&
        (opt.value.trim().toLowerCase().includes(target) ||
          target.includes(opt.value.trim().toLowerCase())),
    ),
  );
  return partialColorMatch || variants[0] || null;
}
