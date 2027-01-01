import {Link, useLoaderData} from 'react-router';
import type {Route} from './+types/pages.$handle';
import {ContactAtelierView} from '~/components/ContactAtelierView';
import {redirectIfHandleIsLocalized} from '~/lib/redirect';
import {buildSeoMeta} from '~/lib/seo';

export const meta: Route.MetaFunction = ({data}) => {
  const title = data?.page?.seo?.title?.trim() || `CRUSH CLOTHING | ${data?.page?.title ?? 'Atelier'}`;
  const description =
    data?.page?.seo?.description?.trim() ||
    (data?.isContactPage
      ? 'Connect with the CRUSH CLOTHING Client Care desk for order tracking, sizing consultations, 7-day returns, and concierge assistance.'
      : 'The House of CRUSH CLOTHING. Sculptural silhouettes, modern tailoring, and unapologetic presence designed for the contemporary woman.');
  const canonicalPath = data?.isContactPage
    ? '/contact'
    : data?.handle
      ? `/pages/${data.handle}`
      : undefined;

  return buildSeoMeta({
    title,
    description,
    url: data?.origin && canonicalPath ? `${data.origin}${canonicalPath}` : undefined,
  });
};

export async function loader(args: Route.LoaderArgs) {
  const deferredData = loadDeferredData(args);
  const criticalData = await loadCriticalData(args);
  return {...deferredData, ...criticalData};
}

async function loadCriticalData({context, request, params}: Route.LoaderArgs) {
  if (!params.handle) {
    throw new Error('Missing page handle');
  }

  const origin = new URL(request.url).origin;
  const normalizedHandle = params.handle.toLowerCase();
  if (normalizedHandle === 'contact' || normalizedHandle === 'contact-us') {
    return {
      origin,
      handle: params.handle,
      isContactPage: true,
      page: {
        title: 'Contact Us',
        body: '',
        seo: null,
      },
    };
  }

  let page = null;
  try {
    const res = await context.storefront.query(PAGE_QUERY, {
      variables: {
        handle: params.handle,
      },
    });
    page = res?.page;
  } catch {
    page = null;
  }

  if (!page) {
    // Graceful fallback for About and editorial pages
    if (params.handle === 'about') {
      page = {
        title: 'About CRUSH CLOTHING',
        seo: null,
        body: `
          <div class="space-y-8 font-body text-base text-[var(--color-ink)]/80 leading-relaxed">
            <p class="font-display text-xl sm:text-2xl font-medium text-[var(--color-ink)] leading-snug">
              CRUSH CLOTHING is an online women&apos;s fashion storefront offering dresses, two-piece sets, tops, and occasionwear designed for effortless, everyday confidence.
            </p>
            <p>
              We focus on wearable silhouettes, clear sizing guidance, and straightforward shopping — from transparent shipping estimates before checkout to responsive customer care when you need help with fit or an order.
            </p>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6 border-t border-[var(--color-stone)]">
              <div>
                <h3 class="font-display text-xs font-semibold tracking-widest uppercase text-[var(--color-ink)] mb-2">Curated Styles</h3>
                <p class="text-xs text-[var(--color-ink)]/70">Everyday tops, date-night dresses, coordinated sets, and occasion looks selected for modern wardrobes.</p>
              </div>
              <div>
                <h3 class="font-display text-xs font-semibold tracking-widest uppercase text-[var(--color-ink)] mb-2">Transparent Policies</h3>
                <p class="text-xs text-[var(--color-ink)]/70">Tracked standard shipping (7–10 business days) and a clear 7-day return policy for damaged items or size issues.</p>
              </div>
              <div>
                <h3 class="font-display text-xs font-semibold tracking-widest uppercase text-[var(--color-ink)] mb-2">Direct Support</h3>
                <p class="text-xs text-[var(--color-ink)]/70">Real email support at hello@crushclothing.co Monday–Friday with replies within 1 business day.</p>
              </div>
            </div>
            <div class="flex flex-wrap gap-3 pt-4 border-t border-[var(--color-stone)]">
              <a href="/policies/shipping-policy" class="text-xs font-display uppercase tracking-wider underline underline-offset-4">Shipping Policy</a>
              <a href="/policies/refund-policy" class="text-xs font-display uppercase tracking-wider underline underline-offset-4">7-Day Return Policy</a>
              <a href="/contact" class="text-xs font-display uppercase tracking-wider underline underline-offset-4">Contact Support</a>
            </div>
          </div>
        `,
      };
    } else {
      throw new Response('Page not found', {status: 404});
    }
  } else {
    redirectIfHandleIsLocalized(request, {
      handle: params.handle,
      data: page as any,
    });
  }

  return {origin, handle: params.handle, isContactPage: false, page};
}

function loadDeferredData({context: _context}: Route.LoaderArgs) {
  return {};
}

export default function Page() {
  const {isContactPage, page} = useLoaderData<typeof loader>();

  if (isContactPage) {
    return <ContactAtelierView />;
  }

  return (
    <div className="crush-page bg-[var(--color-ivory)] text-[var(--color-ink)] min-h-[75vh] py-16 sm:py-24">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Navigation Breadcrumb */}
        <Link
          to="/"
          className="font-display text-xs tracking-widest uppercase text-[var(--color-ink)]/60 hover:text-[var(--color-ink)] no-underline mb-8 inline-block"
        >
          ← Back to Home
        </Link>

        <header className="mb-12 pb-6 border-b border-[var(--color-stone)]">
          <span className="font-display text-[10px] font-semibold tracking-[0.3em] uppercase text-[var(--color-ink)]/50 block mb-2">
            CRUSH CLOTHING
          </span>
          <h1 className="font-display font-bold text-4xl sm:text-6xl tracking-[0.06em] uppercase text-[var(--color-ink)] m-0 leading-tight">
            {page.title}
          </h1>
        </header>

        <main
          className="prose prose-neutral max-w-none space-y-6"
          dangerouslySetInnerHTML={{__html: page.body}}
        />

        {/* Brand Contact Box */}
        <div className="mt-16 p-8 bg-[var(--color-stone-light)]/60 border border-[var(--color-stone)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <h3 className="font-display text-xs font-semibold tracking-widest uppercase text-[var(--color-ink)] mb-1">
              Customer Support &amp; Sizing Help
            </h3>
            <p className="font-body text-xs text-[var(--color-ink)]/70 m-0">
              Available Monday through Friday at hello@crushclothing.co (replies within 1 business day).
            </p>
          </div>
          <Link
            to="/contact"
            className="crush-btn crush-btn-primary shrink-0 no-underline"
          >
            Contact Support →
          </Link>
        </div>
      </div>
    </div>
  );
}

const PAGE_QUERY = `#graphql
  query Page(
    $language: LanguageCode,
    $country: CountryCode,
    $handle: String!
  )
  @inContext(language: $language, country: $country) {
    page(handle: $handle) {
      id
      title
      handle
      body
      seo {
        description
        title
      }
    }
  }
` as const;
