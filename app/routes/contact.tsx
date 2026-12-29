import type {Route} from './+types/contact';
import {
  ContactAtelierView,
  type ContactActionResult,
} from '~/components/ContactAtelierView';
import {syncKlaviyoProfile, trackKlaviyoCustomEvent} from '~/lib/otp.server';
import {validateSameOrigin} from '~/lib/security.server';
import {buildSeoMeta} from '~/lib/seo';

export const meta: Route.MetaFunction = ({data}) =>
  buildSeoMeta({
    title: 'CRUSH CLOTHING | Contact Us',
    description:
      'Connect with the CRUSH CLOTHING Client Care desk for order tracking, sizing consultations, damaged-item returns (with unboxing proof), and size replacements.',
    url: data?.origin ? `${data.origin}/contact` : undefined,
  });

export async function loader({request}: Route.LoaderArgs) {
  return {origin: new URL(request.url).origin};
}

export async function action({request, context}: Route.ActionArgs): Promise<ContactActionResult> {
  validateSameOrigin(request);
  const formData = await request.formData();
  const name = String(formData.get('name') ?? '').trim().slice(0, 120);
  const email = String(formData.get('email') ?? '').trim().toLowerCase().slice(0, 160);
  const topic = String(formData.get('topic') ?? 'General Inquiry').trim().slice(0, 80);
  const orderNumber = String(formData.get('orderNumber') ?? '').trim().slice(0, 40);
  const message = String(formData.get('message') ?? '').trim().slice(0, 2000);

  if (name.length < 2) {
    return {ok: false, error: 'Please enter your full name.'};
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return {ok: false, error: 'Please provide a valid email address.'};
  }
  if (message.length < 10) {
    return {
      ok: false,
      error: 'Please share a brief message (at least 10 characters).',
    };
  }

  const suffix = Math.floor(100000 + Math.random() * 900000);
  const ticketId = `CRUSH-${suffix}`;
  const [firstName, ...rest] = name.split(/\s+/);
  const lastName = rest.join(' ');

  const [, eventTracked] = await Promise.all([
    syncKlaviyoProfile(
      {email, firstName, lastName, subscribe: false, source: 'CRUSH Contact Concierge'},
      context.env,
    ),
    trackKlaviyoCustomEvent(
      'CRUSH_SUPPORT_TICKET',
      {
        email,
        firstName,
        lastName,
        properties: {
          ticket_id: ticketId,
          topic,
          order_number: orderNumber || null,
          message,
        },
      },
      context.env,
    ),
  ]);

  if (!eventTracked) {
    return {
      ok: false,
      error:
        'Client Care desk submission is temporarily unavailable. Please email hello@crushclothing.co directly with your order number so we can assist right away.',
    };
  }

  return {
    ok: true,
    ticketId,
    submitted: {
      name,
      email,
      topic,
      orderNumber,
      message,
    },
  };
}

export default function ContactPage() {
  return <ContactAtelierView />;
}
