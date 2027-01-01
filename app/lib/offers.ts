export interface FirstOrderOfferConfig {
  /**
   * Feature flag: keep false until the store owner creates and approves
   * the corresponding Shopify discount code in Shopify Admin.
   */
  enabled: boolean;
  headline: string;
  discountPercent: number;
  discountCode: string;
  minPurchaseUsd: number;
  eligibilityNote: string;
  termsText: string;
}

export const FIRST_ORDER_OFFER_CONFIG: FirstOrderOfferConfig = {
  enabled: false,
  headline: 'Your First Crush — 15% Off Your First Order',
  discountPercent: 15,
  discountCode: 'FIRSTCRUSH15',
  minPurchaseUsd: 50,
  eligibilityNote: 'Valid on your first order at crushclothing.co',
  termsText:
    'Applies to first-time orders meeting the minimum subtotal before shipping and taxes. Cannot be combined with other promo codes.',
};
