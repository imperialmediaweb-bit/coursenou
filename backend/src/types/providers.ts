/**
 * The parts of payment-provider responses this code reads. Not complete
 * descriptions of the APIs — only the fields used, so a typo in a field name
 * is a compile error rather than a silent `undefined`.
 */

export interface PayPalTokenResponse {
  access_token: string;
}

export interface PayPalLink {
  rel: string;
  href: string;
}

export interface PayPalSubscription {
  id: string;
  status: string;
  plan_id: string;
  custom_id?: string;
  links?: PayPalLink[];
  billing_info?: { last_payment?: { time?: string } };
}

export interface PayPalVerifyResponse {
  verification_status: string;
}

export interface PaystackMetadata {
  userId?: string;
  plan?: string;
}

export interface PaystackResponse<T> {
  status: boolean;
  message?: string;
  data: T;
}

export interface PaystackInitializeData {
  authorization_url: string;
  reference: string;
}

export interface PaystackTransaction {
  status: string;
  reference: string;
  metadata?: PaystackMetadata;
}
