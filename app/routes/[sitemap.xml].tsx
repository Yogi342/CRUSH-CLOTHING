import type {Route} from './+types/[sitemap.xml]';
import {getSitemapIndex} from '@shopify/hydrogen';

export async function loader({
  request,
  context: {storefront},
}: Route.LoaderArgs) {
  const response = await getSitemapIndex({
    storefront,
    request,
  });

  const origin = new URL(request.url).origin;
  const xml = await response.text();
  const atelierEntry = `<sitemap><loc>${origin}/sitemap-atelier.xml</loc></sitemap>`;
  const updatedXml = xml.includes('</sitemapindex>')
    ? xml.replace('</sitemapindex>', `${atelierEntry}</sitemapindex>`)
    : xml;

  return new Response(updatedXml, {
    status: response.status,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': `max-age=${60 * 60 * 24}`,
    },
  });
}
