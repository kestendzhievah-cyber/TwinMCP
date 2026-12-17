/**
 * Unified Webhook Router — centralizes signature verification, idempotency,
 * and event routing for all webhook providers (Stripe, QStash, etc.).
 *
 * Replaces fragmented handlers across 8+ route files.
 *
 * Usage:
 *   import { createWebhookRouter, verifyStripeSignature, verifyQStashSignature } from "@/lib/billing/webhooks";
 *
 *   const router = createWebhookRouter({
 *     stripe: { secret: process.env.STRIPE_WEBHOOK_SECRET!, handlers: stripeHandlers },
 *     qstash: { signingKeys: { current: process.env.QSTASH_CURRENT_SIGNING_KEY!, next: process.env.QSTASH_NEXT_SIGNING_KEY! } }
 *   });
 *
 *   export async function POST(req: NextRequest) {
 *     return router.route(req);
 *   }
 */
import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { getDb } from "@/db";
import { processedStripeEvents } from "@/db/schema";
import { eq } from "drizzle-orm";
import { Receiver } from "@upstash/qstash";

/** Supported webhook providers */
export type Provider = "stripe" | "qstash" | "custom";

/** Generic webhook event */
export interface WebhookEvent<TPayload = unknown> {
  id: string;
  type: string;
  payload: TPayload;
  rawBody: string;
  headers: Record<string, string>;
  provider: Provider;
  receivedAt: Date;
}

/** Handler function for a specific event type */
export type EventHandler<TPayload = unknown> = (event: WebhookEvent<TPayload>) => Promise<void>;

/** Provider-specific configuration */
export interface ProviderConfig {
  /** Provider name for logging/errors */
  name: string;
  /** Verify the incoming request signature */
  verifySignature: (
    req: NextRequest,
    rawBody: string
  ) => Promise<{ event: unknown; providerEventId: string; providerEventType: string }>;
  /** Optional: list of event types this provider handles (for early filtering) */
  handledEventTypes?: string[];
  /** Event handlers for this provider */
  handlers?: Record<string, EventHandler>;
}

/** Idempotency store interface */
export interface IdempotencyStore {
  /** Check if event was already processed. Returns true if new (claim taken). */
  claim(eventId: string, eventType: string): Promise<boolean>;
  /** Release a claimed event (on handler failure) */
  release(eventId: string): Promise<void>;
}

/** Default idempotency store using processed_stripe_events table */
export const defaultIdempotencyStore: IdempotencyStore = {
  async claim(eventId: string, eventType: string): Promise<boolean> {
    try {
      const inserted = await getDb()
        .insert(processedStripeEvents)
        .values({ eventId, type: eventType })
        .onConflictDoNothing({ target: processedStripeEvents.eventId })
        .returning({ eventId: processedStripeEvents.eventId });
      return inserted.length > 0;
    } catch (err) {
      console.error("[webhook] idempotency check failed:", err);
      return true; // Fail open
    }
  },

  async release(eventId: string): Promise<void> {
    await getDb().delete(processedStripeEvents).where(eq(processedStripeEvents.eventId, eventId));
  },
};

/** Webhook router configuration */
export interface WebhookRouterConfig {
  /** Per-provider configuration */
  providers: Record<string, ProviderConfig>;
  /** Custom idempotency store (defaults to processed_stripe_events) */
  idempotencyStore?: IdempotencyStore;
  /** Fallback handler for unhandled event types */
  onUnhandledEvent?: (event: WebhookEvent) => Promise<void>;
  /** Called when signature verification fails */
  onSignatureError?: (err: Error, provider: string) => NextResponse;
}

/** Create a webhook router with the given configuration */
export function createWebhookRouter(config: WebhookRouterConfig) {
  const idempotency = config.idempotencyStore ?? defaultIdempotencyStore;

  return {
    /** Route an incoming request to the appropriate handler */
    async route(req: NextRequest): Promise<NextResponse> {
      const providerName = req.headers.get("x-webhook-provider") ?? "stripe";
      const provider = config.providers[providerName];
      if (!provider) {
        return NextResponse.json({ error: `Unknown provider: ${providerName}` }, { status: 400 });
      }

      const rawBody = await req.text();
      const headers = Object.fromEntries(req.headers.entries());

      // Verify signature
      let verifiedEvent: unknown;
      let providerEventId: string;
      let providerEventType: string;
      try {
        const verified = await provider.verifySignature(req, rawBody);
        verifiedEvent = verified.event;
        providerEventId = verified.providerEventId;
        providerEventType = verified.providerEventType;
      } catch (err) {
        console.error(`[webhook:${provider.name}] signature verification failed:`, err);
        if (config.onSignatureError) {
          return config.onSignatureError(err as Error, provider.name);
        }
        return NextResponse.json({ error: "invalid signature" }, { status: 400 });
      }

      // Early filter: skip event types we don't handle
      if (
        provider.handledEventTypes?.length &&
        !provider.handledEventTypes.includes(providerEventType)
      ) {
        return NextResponse.json({ received: true, ignored: true });
      }

      // Idempotency check
      const isNew = await idempotency.claim(providerEventId, providerEventType);
      if (!isNew) {
        return NextResponse.json({ received: true, deduped: true });
      }

      // Build unified event
      const event: WebhookEvent = {
        id: providerEventId,
        type: providerEventType,
        payload: verifiedEvent,
        rawBody,
        headers,
        provider: providerName as Provider,
        receivedAt: new Date(),
      };

      // Route to handler
      const handler = provider.handlers?.[providerEventType];
      if (handler) {
        try {
          await handler(event);
        } catch (err) {
          // Release claim on failure so Stripe retries
          await idempotency
            .release(providerEventId)
            .catch((e) =>
              console.error(`[webhook:${provider.name}] failed to release idempotency claim:`, e)
            );
          console.error(`[webhook:${provider.name}] handler failed for ${providerEventType}:`, err);
          return NextResponse.json({ error: "handler failed" }, { status: 500 });
        }
      } else if (config.onUnhandledEvent) {
        await config.onUnhandledEvent(event);
      }

      return NextResponse.json({ received: true });
    },

    /** Register a handler for a specific event type on a provider */
    on(providerName: string, eventType: string, handler: EventHandler) {
      const provider = config.providers[providerName];
      if (!provider) throw new Error(`Provider ${providerName} not configured`);
      if (!provider.handlers) provider.handlers = {};
      provider.handlers[eventType] = handler;
    },

    /** Get the underlying idempotency store (for testing) */
    getIdempotencyStore() {
      return idempotency;
    },
  };
}

/** Verify Stripe webhook signature */
export async function verifyStripeSignature(
  req: NextRequest,
  rawBody: string,
  secret: string
): Promise<{ event: Stripe.Event; providerEventId: string; providerEventType: string }> {
  const sig = req.headers.get("stripe-signature");
  if (!sig) throw new Error("missing stripe-signature header");

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2026-03-25.dahlia" });
  const event = stripe.webhooks.constructEvent(rawBody, sig, secret);
  return { event, providerEventId: event.id, providerEventType: event.type };
}

/**
 * Verify a QStash signature with the given signing keys. Throws unless the
 * signature is valid for this body. Pass `url` (the public URL QStash
 * signed for, see jobVerifyUrl) when the app sits behind a proxy.
 */
export async function verifyQStashSignatureFromRequest(
  req: NextRequest,
  rawBody: string,
  currentSigningKey: string,
  nextSigningKey?: string,
  url?: string
): Promise<{ event: unknown; providerEventId: string; providerEventType: string }> {
  const signature = req.headers.get("upstash-signature");
  if (!signature) throw new Error("missing upstash-signature header");
  if (!currentSigningKey) throw new Error("QStash signing key not configured");

  const receiver = new Receiver({ currentSigningKey, nextSigningKey: nextSigningKey ?? "" });
  const valid = await receiver.verify({ signature, body: rawBody, url });
  if (!valid) throw new Error("invalid upstash-signature");

  const event = JSON.parse(rawBody) as {
    messageId?: string;
    id?: string;
    topic?: string;
    type?: string;
  };
  return {
    event,
    providerEventId: event.messageId ?? event.id ?? crypto.randomUUID(),
    providerEventType: event.topic ?? event.type ?? "unknown",
  };
}

/** Create a Stripe provider config with signature verification */
export function createStripeProvider(config: {
  secret: string;
  handlers?: Record<string, (event: WebhookEvent) => Promise<void>>;
  handledEventTypes?: string[];
}): ProviderConfig {
  return {
    name: "stripe",
    verifySignature: async (req: NextRequest, rawBody: string) => {
      const result = await verifyStripeSignature(req, rawBody, config.secret);
      return result;
    },
    handlers: config.handlers,
    handledEventTypes: config.handledEventTypes,
  };
}

/** Create a QStash provider config */
export function createQStashProvider(config: {
  currentSigningKey: string;
  nextSigningKey?: string;
  handlers?: Record<string, (event: WebhookEvent) => Promise<void>>;
  handledEventTypes?: string[];
}): ProviderConfig {
  return {
    name: "qstash",
    verifySignature: async (req: NextRequest, rawBody: string) => {
      const result = await verifyQStashSignatureFromRequest(
        req,
        rawBody,
        config.currentSigningKey,
        config.nextSigningKey
      );
      return result;
    },
    handlers: config.handlers,
    handledEventTypes: config.handledEventTypes,
  };
}

/** Create a custom provider config */
export function createCustomProvider(config: {
  name: string;
  verifySignature: (
    req: NextRequest,
    rawBody: string
  ) => Promise<{ event: unknown; providerEventId: string; providerEventType: string }>;
  handlers?: Record<string, (event: WebhookEvent) => Promise<void>>;
  handledEventTypes?: string[];
}): ProviderConfig {
  return {
    name: config.name,
    verifySignature: config.verifySignature,
    handlers: config.handlers,
    handledEventTypes: config.handledEventTypes,
  };
}
