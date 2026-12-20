import type {Route} from './+types/contact';
import {
  ContactAtelierView,
  type ContactActionResult,
} from '~/components/ContactAtelierView';
import {buildSeoMeta} from '~/lib/seo';

export const meta: Route.MetaFunction = ({data}) =>
  buildSeoMeta({
    title: 'CRUSH CLOTHING | Contact Us',
    description:
      'Connect with the CRUSH CLOTHING Client Care desk for order tracking, sizing consultations, 7-day returns, and concierge assistance.',
    url: data?.origin ? `${data.origin}/contact` : undefined,
  });

export async function loader({request}: Route.LoaderArgs) {
  return {origin: new URL(request.url).origin};
}

export async function action({request}: Route.ActionArgs): Promise<ContactActionResult> {
  const formData = await request.formData();
  const name = String(formData.get('name') ?? '').trim();
  const email = String(formData.get('email') ?? '').trim();
  const topic = String(formData.get('topic') ?? 'General Inquiry').trim();
  const orderNumber = String(formData.get('orderNumber') ?? '').trim();
  const message = String(formData.get('message') ?? '').trim();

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

  return {
    ok: true,
    ticketId,
    submitted: {
      name: name.slice(0, 120),
      email: email.slice(0, 160),
      topic: topic.slice(0, 80),
      orderNumber: orderNumber.slice(0, 40),
      message: message.slice(0, 2000),
    },
  };
}

export default function ContactPage() {
  return <ContactAtelierView />;
}
