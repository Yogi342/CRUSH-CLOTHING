/// <reference types="vite/client" />
/// <reference types="react-router" />
/// <reference types="@shopify/oxygen-workers-types" />
/// <reference types="@shopify/hydrogen/react-router-types" />

// Enhance TypeScript's built-in typings.
import '@total-typescript/ts-reset';

declare global {
  interface Env {
    SESSION_SECRET: string;
    RESEND_API_KEY?: string;
    RESEND_FROM_EMAIL?: string;
    KLAVIYO_PRIVATE_KEY?: string;
    KLAVIYO_LIST_ID?: string;
    SENDGRID_API_KEY?: string;
    SENDGRID_FROM_EMAIL?: string;
    BREVO_API_KEY?: string;
    BREVO_FROM_EMAIL?: string;
    OTP_EMAIL_WEBHOOK?: string;
    PUBLIC_GA4_MEASUREMENT_ID?: string;
    PUBLIC_GTM_ID?: string;
    PUBLIC_CLARITY_PROJECT_ID?: string;
    PUBLIC_TIKTOK_PIXEL_ID?: string;
    TIKTOK_EVENTS_API_TOKEN?: string;
    JUDGEME_API_TOKEN?: string;
    JUDGEME_SHOP_DOMAIN?: string;
    [key: string]: any;
  }
}
