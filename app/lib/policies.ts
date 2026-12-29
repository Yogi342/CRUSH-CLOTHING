export type PolicySlug =
  | 'refund-policy'
  | 'shipping-policy'
  | 'terms-of-service'
  | 'privacy-policy';

export interface PolicyHighlight {
  label: string;
  value: string;
  note: string;
}

export interface PolicyCallout {
  tone: 'dark' | 'ivory' | 'warning';
  title: string;
  body: string;
  chips?: string[];
}

export interface PolicySection {
  id: string;
  number: string;
  heading: string;
  paragraphs?: string[];
  bullets?: Array<{label?: string; text: string}>;
  callout?: PolicyCallout;
}

export interface AtelierPolicyDocument {
  slug: PolicySlug;
  badge: string;
  title: string;
  shortTitle: string;
  cardSummary: string;
  effectiveDate: string;
  subtitle: string;
  highlights: PolicyHighlight[];
  sections: PolicySection[];
}

export const POLICY_CANONICAL_ORDER: PolicySlug[] = [
  'refund-policy',
  'shipping-policy',
  'terms-of-service',
  'privacy-policy',
];

const POLICY_ALIASES: Record<string, PolicySlug> = {
  'refund-policy': 'refund-policy',
  'return-policy': 'refund-policy',
  'returns-and-refunds': 'refund-policy',
  'shipping-policy': 'shipping-policy',
  'shipping-and-delivery': 'shipping-policy',
  'terms-of-service': 'terms-of-service',
  'terms-and-conditions': 'terms-of-service',
  'privacy-policy': 'privacy-policy',
};

export const ATELIER_POLICIES: Record<PolicySlug, AtelierPolicyDocument> = {
  'refund-policy': {
    slug: 'refund-policy',
    badge: 'Client Care · Strict Return, Replacement & Refund Policy',
    title: 'Return, Replacement & Refund Policy',
    shortTitle: 'Refund & Return Policy',
    cardSummary:
      'Returns & refunds apply strictly to damaged/defective items with mandatory unboxing photo or video proof. Size issues are eligible for replacement only.',
    effectiveDate: 'Updated December 30, 2026',
    subtitle:
      'Please review carefully before ordering. To maintain quality control and fair pricing for all US customers, refunds are issued strictly for verified damaged or defective items backed by unboxing proof, while size issues qualify for replacement only.',
    highlights: [
      {
        label: 'Damaged / Defective Returns',
        value: '48 Hours',
        note: 'Mandatory unboxing photo or video proof',
      },
      {
        label: 'Size Issues',
        value: 'Replacement Only',
        note: 'No cash refunds · Within 7 days',
      },
      {
        label: 'Change of Mind',
        value: 'Not Accepted',
        note: 'Final sale once delivered',
      },
      {
        label: 'Refund Processing',
        value: '5–7 Business Days',
        note: 'Approved damaged-item claims only',
      },
    ],
    sections: [
      {
        id: 'return-eligibility',
        number: '01',
        heading: 'Damaged or Defective Items Only (Returns & Refunds)',
        paragraphs: [
          'CRUSH CLOTHING accepts returns and issues refunds strictly if your item arrives damaged, defective, or incorrect due to a fulfillment error. We do not accept returns or issue refunds for change of mind, buyer’s remorse, minor color variations caused by screen lighting, or styling preferences.',
          'All damage, defect, or wrong-item claims must be reported within 48 hours of the carrier’s official “Delivered” timestamp to hello@crushclothing.co (or via Account → Orders). Requests submitted after 48 hours will be automatically declined.',
        ],
        callout: {
          tone: 'warning',
          title: 'Mandatory Unboxing Proof Required (No Exceptions)',
          body: 'To prevent fraud and verify transit or manufacturing damage, you MUST provide clear unboxing proof captured at the exact time of opening the package: (1) an unedited, continuous unboxing video starting with the sealed outer shipping package and clearly readable shipping label, OR (2) clear, timestamped unboxing photos showing the unopened/outer packaging, shipping label, garment tag, and exact defect. Claims submitted without unboxing photo or video proof will NOT be accepted or refunded.',
        },
      },
      {
        id: 'size-replacements',
        number: '02',
        heading: 'Size Issues — Replacement Only (No Refunds)',
        paragraphs: [
          'We provide detailed garment measurement charts and our Smart Size Advisor on product pages so you can select your fit accurately before checkout. If an item does not fit as expected, it is NOT eligible for a cash refund.',
          'Eligible sizing issues qualify for a one-time size replacement (same style, different size) within 7 calendar days of delivery, subject to current stock availability. If the requested size is out of stock, store credit may be issued at our discretion.',
        ],
        bullets: [
          {
            label: 'Unworn & Original Condition',
            text: 'Items sent for size replacement must be strictly unworn, unwashed, unstained, odor-free, and unaltered—free of makeup, deodorant, perfume, or pet hair.',
          },
          {
            label: 'Original Tags & Packaging',
            text: 'All original designer hangtags, hygiene liners, barcode labels, and protective clear garment bags must remain completely intact and attached.',
          },
          {
            label: 'Return Dispatch & Shipping',
            text: 'Approved replacement items must be shipped back within 5 business days of authorization. Return shipping for size replacements is the customer’s responsibility.',
          },
        ],
      },
      {
        id: 'inspection-rejections',
        number: '03',
        heading: 'Strict Inspection Standards & Automatic Rejections',
        paragraphs: [
          'Every incoming item undergoes a thorough quality inspection upon arrival at our fulfillment center. CRUSH CLOTHING reserves the right to deny any return or replacement request that does not meet our policy criteria.',
        ],
        bullets: [
          {
            label: 'Missing Unboxing Evidence',
            text: 'Damage or defect claims without clear unboxing photo or continuous unboxing video proof recorded while opening the sealed parcel.',
          },
          {
            label: 'Signs of Wear or Tampering',
            text: 'Garments showing wrinkles from wear, washing, alterations, odors, stains, missing tags, or missing SKU garment bags.',
          },
          {
            label: 'Missed Deadlines',
            text: 'Damage claims submitted after 48 hours of delivery, size replacement requests after 7 days of delivery, or approved parcels shipped late.',
          },
          {
            label: 'Unauthorized Shipments',
            text: 'Packages mailed back without prior written approval from hello@crushclothing.co will be refused or returned at the sender’s expense.',
          },
        ],
      },
      {
        id: 'non-returnable',
        number: '04',
        heading: 'Final Sale & Non-Returnable Categories',
        paragraphs: [
          'Due to hygiene regulations and markdown pricing, the following categories are strictly final sale and ineligible for return, replacement, store credit, or refund unless the item arrived damaged with valid unboxing photo/video proof:',
        ],
        callout: {
          tone: 'dark',
          title: 'Final Sale Categories (No Exceptions)',
          body: 'Items in these categories cannot be returned or replaced for sizing or preference:',
          chips: [
            'Bodysuits',
            'Swimwear',
            'Intimates & Lingerie',
            'Jewelry & Accessories',
            'Beauty & Skincare',
            'Face Masks',
            'Clearance & Final Sale Items',
          ],
        },
      },
      {
        id: 'refund-timeline',
        number: '05',
        heading: 'Approved Refund Method & Processing Timeline',
        bullets: [
          {
            label: 'Verification Window',
            text: 'Once an approved damaged/defective return is received and passes inspection, allow 5 to 7 business days for processing.',
          },
          {
            label: 'Original Payment Method',
            text: 'Approved refunds for verified damaged, defective, or wrong items are credited strictly back to the original form of payment used at checkout.',
          },
          {
            label: 'Original Shipping Fees',
            text: 'Original shipping charges are non-refundable except where CRUSH CLOTHING confirms a fulfillment error or transit defect via unboxing proof.',
          },
          {
            label: 'Bank Posting Time',
            text: 'Depending on your US bank or card issuer, funds typically appear on statements within 2–5 additional business days after processing.',
          },
        ],
      },
      {
        id: 'order-cancellations',
        number: '06',
        heading: 'Order Cancellations & Policy Acceptance',
        paragraphs: [
          'Orders enter fulfillment shortly after checkout. You may cancel an eligible order within 24 hours of placement only while the "Cancel Order" option remains visible inside Account → Orders. Once picking or carrier handoff begins, orders cannot be canceled or modified.',
          'By placing an order on www.crushclothing.co, you acknowledge and agree to this Return, Replacement & Refund Policy, including the mandatory unboxing photo/video requirement for damage claims and our replacement-only rule for sizing issues.',
        ],
      },
    ],
  },

  'shipping-policy': {
    slug: 'shipping-policy',
    badge: 'Fulfillment · US, UK & CA',
    title: 'Shipping & Delivery Policy',
    shortTitle: 'Shipping Policy',
    cardSummary:
      'Weight-based shipping rates, estimated delivery windows, split-package rules, and tracking.',
    effectiveDate: 'Updated December 2026',
    subtitle:
      'Shipping is calculated at checkout based on your delivery address and order weight.',
    highlights: [
      {
        label: 'Shipping Rates',
        value: 'Calculated at checkout',
        note: 'Based on destination and order weight',
      },
      {
        label: 'Standard Delivery Window',
        value: '7–10 Business Days',
        note: 'Depends on fulfillment hub & tier',
      },
      {
        label: 'Cancellation Window',
        value: 'Up to 24 Hours',
        note: 'Only before warehouse processing starts',
      },
      {
        label: 'Split Shipments',
        value: 'No Extra Fee',
        note: 'Return window starts on final box',
      },
    ],
    sections: [
      {
        id: 'rates-thresholds',
        number: '01',
        heading: 'Shipping Rates',
        paragraphs: [
          'Shipping is calculated at checkout based on your delivery address and order weight. Standard shipping is available for United States, United Kingdom, and Canada addresses.',
          'Enter your delivery address at checkout to see the available shipping rates before paying.',
        ],
      },
      {
        id: 'processing-transit',
        number: '02',
        heading: 'Fulfillment & Transit Timelines (7–10 Business Days)',
        paragraphs: [
          'Orders are queued for dispatch immediately after payment verification. Depending on whether your selected silhouettes dispatch from our United States fulfillment center or an international partner atelier, standard door-to-door delivery typically spans 7 to 10 business days.',
          'Exact estimated delivery dates and live tracking milestones appear inside your order confirmation email and Account → Orders dashboard as soon as the carrier scans your parcel.',
        ],
      },
      {
        id: 'split-packages',
        number: '03',
        heading: 'Split-Package Orders',
        paragraphs: [
          'If your order pairs garments housed across multiple atelier fulfillment hubs, pieces may ship separately so in-stock items reach you sooner without delaying your entire order.',
          'Split deliveries never add duplicate shipping charges. Each parcel carries its own tracking number, and your 48-hour damaged-item claim window (with unboxing proof) or 7-day size replacement window begins only after the final package in your order is delivered.',
        ],
      },
      {
        id: 'address-changes-cancellations',
        number: '04',
        heading: 'Address Accuracy & Order Modifications',
        bullets: [
          {
            label: 'Verify Checkout Details',
            text: 'Please double-check apartment numbers, postal codes, and contact numbers before completing checkout. Original shipping charges are non-refundable for undeliverable addresses.',
          },
          {
            label: 'Rapid Dispatch Window',
            text: 'Cancellation is available only within 24 hours of purchase while the "Cancel Order" control remains active under Account → Orders. Once fulfillment begins, shipping addresses and items cannot be altered.',
          },
        ],
      },
      {
        id: 'customs-issues',
        number: '05',
        heading: 'Customs, Transit Delays & Damaged Parcels',
        paragraphs: [
          'For international shipments outside the United States, any local import duties or customs assessments required by destination authorities are governed by local carrier terms.',
          'If your package arrives visibly damaged or shows a shipping discrepancy, submit a claim within 7 days of delivery with clear photos of the garment, hangtags, and outer packaging label so our client care team can resolve it promptly.',
        ],
      },
    ],
  },

  'terms-of-service': {
    slug: 'terms-of-service',
    badge: 'Legal Agreement · United States',
    title: 'Terms & Conditions',
    shortTitle: 'Terms & Conditions',
    cardSummary:
      'Governing terms for orders, 18+ eligibility, pricing, cancellations, intellectual property, and US individual arbitration.',
    effectiveDate: 'Updated December 2026',
    subtitle:
      'Please review these Terms & Conditions carefully before accessing crushclothing.co or placing an order with CRUSH CLOTHING LLC.',
    highlights: [
      {
        label: 'Age Eligibility',
        value: '18+ Years',
        note: 'Or legal age of majority',
      },
      {
        label: 'Order Cancellations',
        value: 'Within 24 Hours',
        note: 'Pre-fulfillment only; not guaranteed',
      },
      {
        label: 'Return Standards',
        value: '7-Day Policy',
        note: 'Up to 20% fee if non-compliant',
      },
      {
        label: 'Dispute Resolution',
        value: 'Arbitration (US)',
        note: 'Binding individual arbitration notice',
      },
    ],
    sections: [
      {
        id: 'acceptance-eligibility',
        number: '01',
        heading: 'Acceptance of Terms & Eligibility (18+)',
        paragraphs: [
          'By browsing crushclothing.co, creating a client account, or purchasing garments from CRUSH CLOTHING LLC ("CRUSH CLOTHING", "we", "us"), you agree to be bound by these Terms & Conditions and all linked store policies.',
          'You may use our storefront and complete purchases only if you are at least 18 years of age (or the legal age of majority in your jurisdiction), capable of forming a binding contract, and not barred from receiving services under applicable law.',
        ],
      },
      {
        id: 'account-integrity',
        number: '02',
        heading: 'Client Accounts & Accuracy',
        paragraphs: [
          'You agree to provide current, complete, and accurate billing, contact, and shipping information for every order. You are responsible for safeguarding your account login credentials and for all activity conducted under your account.',
        ],
      },
      {
        id: 'products-pricing',
        number: '03',
        heading: 'Merchandise Presentation, Pricing & Availability',
        paragraphs: [
          'We photograph and calibrate every colorway as accurately as digital displays allow; however, screen calibrations vary and subtle variations in tone or weave may occur.',
          'Prices may be displayed across regional currencies selectable in our header menu and are subject to adjustment prior to order confirmation. All orders remain subject to inventory availability, and we reserve the right to limit quantities or decline orders affected by pricing or stock errors.',
        ],
      },
      {
        id: 'cancellations-returns',
        number: '04',
        heading: 'Order Cancellations, Final Sale & Returns',
        paragraphs: [
          'Once submitted, orders enter rapid fulfillment processing. Cancellation is possible within 24 hours only when the pre-fulfillment cancellation option remains active in Account → Orders.',
          'All returns and refunds apply strictly to damaged, defective, or incorrect items reported within 48 hours of delivery with mandatory unboxing photo or continuous unboxing video proof. Size issues are eligible for one-time replacement only within 7 days (unworn with original tags & packaging). Final sale categories (bodysuits, swimwear, intimates/lingerie, jewelry, beauty products, face masks, and clearance items) are strictly excluded as detailed in our Return, Replacement & Refund Policy.',
        ],
      },
      {
        id: 'intellectual-property',
        number: '05',
        heading: 'Intellectual Property & Permitted Use',
        paragraphs: [
          'All editorial photography, lookbooks, copy, size guides, site code, logos, and CRUSH ATELIER trademarks are the exclusive property of CRUSH CLOTHING LLC and our licensors.',
          'You may not copy, scrape, redistribute, commercially exploit, or create derivative works from site media or branding without prior written consent.',
        ],
      },
      {
        id: 'arbitration',
        number: '06',
        heading: 'Dispute Resolution & Binding Individual Arbitration (U.S. Customers)',
        callout: {
          tone: 'dark',
          title: 'Important Notice Regarding Arbitration (United States)',
          body: 'By using CRUSH CLOTHING services or placing an order in the United States, you agree that any dispute, claim, or controversy arising out of or relating to these Terms or your purchases will be resolved—except for qualifying small-claims actions—through binding, individual arbitration rather than in court or by jury trial, and on an individual basis only (waiving class or representative actions).',
        },
        paragraphs: [
          'Before initiating formal arbitration, please contact our client concierge at hello@crushclothing.co so we can seek a prompt informal resolution within 30 days.',
        ],
      },
      {
        id: 'liability-updates',
        number: '07',
        heading: 'Limitation of Liability & Policy Updates',
        paragraphs: [
          'To the fullest extent permitted by law, CRUSH CLOTHING LLC shall not be liable for indirect, incidental, or consequential damages arising from site use or carrier transit delays, and our aggregate liability for any order shall not exceed the purchase price paid for the relevant order.',
          'We reserve the right to update these Terms & Conditions at any time. Revisions take effect upon posting with an updated effective date; continued use of crushclothing.co constitutes acceptance of the revised terms.',
        ],
      },
    ],
  },

  'privacy-policy': {
    slug: 'privacy-policy',
    badge: 'Data Protection · Client Privacy',
    title: 'Privacy Policy',
    shortTitle: 'Privacy Policy',
    cardSummary:
      'How we protect client credentials, encrypted payments, cookie choices, and personal data rights across CRUSH CLOTHING.',
    effectiveDate: 'Updated December 2026',
    subtitle:
      'Your trust is foundational to CRUSH CLOTHING. This Privacy Policy explains what client data we collect, how it secures your orders, and your privacy controls.',
    highlights: [
      {
        label: 'Payment Security',
        value: 'PCI Encrypted',
        note: 'Processed via Shopify & Stripe',
      },
      {
        label: 'Cookie Controls',
        value: 'Manageable',
        note: 'Essential vs. analytics preferences',
      },
      {
        label: 'Third-Party Sharing',
        value: 'Contracted Only',
        note: 'Hosting, carriers & payment partners',
      },
      {
        label: 'Privacy Requests',
        value: 'Full Access',
        note: 'hello@crushclothing.co concierge',
      },
    ],
    sections: [
      {
        id: 'info-collected',
        number: '01',
        heading: 'Information We Collect',
        bullets: [
          {
            label: 'Information You Provide',
            text: 'Name, email address, phone number, billing and shipping addresses, account credentials, size preferences, and customer care inquiries or photo verifications submitted during return requests.',
          },
          {
            label: 'Automated Technical Data',
            text: 'Device type, browser version, IP address, selected country/currency, storefront session interactions, and referral/campaign metadata gathered through cookies and telemetry.',
          },
        ],
      },
      {
        id: 'how-we-use',
        number: '02',
        heading: 'How We Use Client Information',
        bullets: [
          {
            label: 'Fulfillment & Returns',
            text: 'Verifying checkout payments, preparing garments for dispatch, sending tracking updates, reviewing damaged-item claims (with unboxing proof) and size replacements, and processing approved refunds.',
          },
          {
            label: 'Personal Concierge & Security',
            text: 'Preventing fraudulent transactions, maintaining account integrity, delivering requested newsletter lookbooks (with one-click unsubscribe), and responding to sizing or order questions.',
          },
        ],
      },
      {
        id: 'third-party-processors',
        number: '03',
        heading: 'Payments & Trusted Service Partners',
        paragraphs: [
          'All financial transactions are processed directly through encrypted, PCI-DSS compliant third-party payment processors—including Shopify Payments, Stripe, Shop Pay, Apple Pay, and Google Pay. CRUSH CLOTHING never stores raw credit card numbers on our servers.',
          'We disclose necessary operational information strictly to trusted service providers acting under confidentiality and data-processing obligations—including cloud hosting infrastructure, shipping/tracking couriers, transactional email delivery, and customer support systems.',
        ],
      },
      {
        id: 'cookies-tracking',
        number: '04',
        heading: 'Cookies & Preference Choices',
        paragraphs: [
          'Our storefront uses essential cookies required for shopping bag persistence, regional currency selection, and secure account sessions, alongside optional analytics and performance cookies to improve browsing speed and merchandising.',
          'You may disable non-essential cookies anytime through your browser settings or manage promotional email consent directly via any email footer link.',
        ],
      },
      {
        id: 'your-rights',
        number: '05',
        heading: 'Your Data Rights & Privacy Contact',
        paragraphs: [
          'Depending on your jurisdiction (including US state privacy laws and international frameworks), you may request access to, correction of, or deletion of personal information we hold about you.',
          'To submit a privacy request or opt out of non-essential communications, email our privacy concierge at hello@crushclothing.co with the subject line "Privacy Request".',
        ],
      },
    ],
  },
};

export function resolveAtelierPolicy(handle?: string): AtelierPolicyDocument | null {
  if (!handle) return null;
  const normalized = handle.trim().toLowerCase();
  const canonical = POLICY_ALIASES[normalized];
  return canonical ? ATELIER_POLICIES[canonical] : null;
}
