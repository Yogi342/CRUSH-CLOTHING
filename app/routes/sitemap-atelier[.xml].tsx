import type {Route} from './+types/sitemap-atelier[.xml]';
import {ATELIER_CATEGORIES, CURATED_COLLECTIONS} from '~/lib/catalog';

export async function loader({request}: Route.LoaderArgs) {
  const origin = new URL(request.url).origin;
  const lastmod = new Date().toISOString().split('T')[0];

  const staticPaths = [
    '/',
    '/collections/all',
    '/collections',
    '/contact',
    '/gift-cards',
    '/policies/shipping-policy',
    '/policies/refund-policy',
    '/policies/privacy-policy',
    '/policies/terms-of-service',
  ];

  const categoryPaths = ATELIER_CATEGORIES.map((c) => `/collections/${c.id}`);
  const curatedPaths = CURATED_COLLECTIONS.map(
    (c) => `/collections/${c.handle}`,
  );

  const allPaths = Array.from(
    new Set([...staticPaths, ...categoryPaths, ...curatedPaths]),
  );

  const urlsXml = allPaths
    .map(
      (path) => `  <url>
    <loc>${origin}${path}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${path === '/' || path.startsWith('/collections') ? 'daily' : 'monthly'}</changefreq>
    <priority>${path === '/' ? '1.0' : path.startsWith('/collections') ? '0.8' : '0.6'}</priority>
  </url>`,
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlsXml}
</urlset>`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': `max-age=${60 * 60 * 24}`,
    },
  });
}
