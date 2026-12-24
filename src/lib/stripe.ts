import Stripe from 'stripe';
import { env } from '../config/env.ts';
import { AppError } from './app-error.ts';

export interface CreateCheckoutInput {
  orderId: string;
  eventTitle: string;
  quantity: number;
  unitPriceMinor: number;
  currency: string;
  customerEmail: string;
  expiresAt: Date;
}

export interface CheckoutSessionResult {
  sessionId: string;
  checkoutUrl: string;
}

export interface RetrievedSessionResult {
  sessionId: string;
  paymentStatus: string;
}

export interface StripeAdapter {
  createCheckoutSession: (
    input: CreateCheckoutInput,
  ) => Promise<CheckoutSessionResult>;
  retrieveCheckoutSession: (
    sessionId: string,
  ) => Promise<RetrievedSessionResult>;
}

const stripeClient = new Stripe(env.STRIPE_SECRET_KEY);

const defaultAdapter: StripeAdapter = {
  async createCheckoutSession(input) {
    if (
      env.STRIPE_SECRET_KEY.includes('placeholder') ||
      env.STRIPE_SECRET_KEY.includes('replace_with')
    ) {
      console.error('STRIPE_SECRET_KEY is still set to a placeholder value.');
      throw new AppError(
        'INTERNAL',
        500,
        'Payment service is temporarily unavailable. Please try again later.',
      );
    }

    const session = await stripeClient.checkout.sessions.create({
      mode: 'payment',
      customer_email: input.customerEmail,
      line_items: [
        {
          price_data: {
            currency: input.currency,
            product_data: {
              name: input.eventTitle,
            },
            unit_amount: input.unitPriceMinor,
          },
          quantity: input.quantity,
        },
      ],
      expires_at: Math.floor(input.expiresAt.getTime() / 1000),
      success_url: `${env.CLIENT_URL}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${env.CLIENT_URL}/payment/cancel?order_id=${input.orderId}`,
      metadata: {
        orderId: input.orderId,
      },
    });

    if (!session.url) {
      throw new Error('Stripe did not return a checkout URL.');
    }

    return {
      sessionId: session.id,
      checkoutUrl: session.url,
    };
  },

  async retrieveCheckoutSession(sessionId) {
    const session = await stripeClient.checkout.sessions.retrieve(sessionId);
    return {
      sessionId: session.id,
      paymentStatus: session.payment_status,
    };
  },
};

let activeAdapter: StripeAdapter = defaultAdapter;

export function setStripeForTests(adapter: StripeAdapter | null): void {
  activeAdapter = adapter ?? defaultAdapter;
}

export function getStripeAdapter(): StripeAdapter {
  return activeAdapter;
}
