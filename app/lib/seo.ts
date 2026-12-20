export interface SeoMetaOptions {
  title: string;
  description: string;
  url?: string;
  image?: string | null;
  type?: 'website' | 'product' | 'article';
  priceAmount?: string | number | null;
  priceCurrency?: string | null;
  availability?: 'instock' | 'oos' | null;
  noIndex?: boolean;
  robots?: string;
}

export function buildSeoMeta({
  title,
  description,
  url,
  image,
  type = 'website',
  priceAmount,
  priceCurrency,
  availability,
  noIndex = false,
  robots,
}: SeoMetaOptions) {
  const cleanDescription = (description || '').replace(/\s+/g, ' ').trim().slice(0, 160);
  const robotsContent =
    robots ||
    (noIndex
      ? 'noindex, nofollow'
      : 'index, follow, max-image-preview:large, max-snippet:-1');
  const tags: Array<Record<string, string>> = [
    {title},
    {name: 'description', content: cleanDescription},
    {
      name: 'robots',
      content: robotsContent,
    },
    {property: 'og:site_name', content: 'CRUSH CLOTHING'},
    {property: 'og:locale', content: 'en_US'},
    {property: 'og:type', content: type},
    {property: 'og:title', content: title},
    {property: 'og:description', content: cleanDescription},
    {name: 'twitter:card', content: image ? 'summary_large_image' : 'summary'},
    {name: 'twitter:title', content: title},
    {name: 'twitter:description', content: cleanDescription},
  ];

  if (url) {
    tags.push({tagName: 'link', rel: 'canonical', href: url});
    tags.push({property: 'og:url', content: url});
  }

  if (image) {
    tags.push({property: 'og:image', content: image});
    tags.push({name: 'twitter:image', content: image});
  }

  if (type === 'product' && priceAmount != null && priceCurrency) {
    tags.push({property: 'product:price:amount', content: String(priceAmount)});
    tags.push({property: 'product:price:currency', content: priceCurrency});
    if (availability) {
      tags.push({property: 'product:availability', content: availability});
    }
  }

  return tags;
}
