import Link from "next/link";
import type { Metadata, Route } from "next";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/marketing/section";
import { offerCopy } from "@/components/marketing/offer-badge";
import { StickyMobileCta } from "@/components/marketing/sticky-mobile-cta";
import { Faq, type FaqItem } from "@/components/marketing/faq";
import { PricingExperience } from "@/components/pricing/pricing-experience";
import { SignupCreditCard } from "@/components/pricing/price-table";
import { TrustSignals } from "@/components/pricing/trust-signals";
import { ComparisonTable } from "@/components/pricing/comparison-table";
import { TrackOnMount } from "@/components/analytics/track-event";
import { JsonLd } from "@/components/seo/json-ld";
import { faqPageSchema, breadcrumbListSchema } from "@/lib/seo/schema";
import { FUNDED_UNLOCKS, walletFacts, walletProductSchema } from "@/components/pricing/wallet-copy";

// Every price on this page comes from lib/wallet/pricing.ts through
// components/pricing/wallet-copy.ts (publicPriceTable, whatTenEuroBuys).

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://twinmcp.fr";
const W = walletFacts("en");

export const metadata: Metadata = {
  title: "Pricing",
  description: `Pay as you go, no subscription. ${W.signupCredit} of free credit at sign-up, no card. Tool calls ${W.per1000Calls} per 1,000, compute from ${W.cpuHour.small} per active CPU-hour. Stops at zero: no surprise bills.`,
  alternates: {
    canonical: "/plans",
    languages: { en: "/plans", fr: "/fr/tarifs", "x-default": "/plans" },
  },
  openGraph: {
    title: `TwinMCP Pricing — pay as you go, ${W.signupCredit} free to start`,
    description: `A prepaid balance, no subscription. ${W.signupCredit} of free credit at sign-up, top-ups from ${W.minTopup}, and calls stop at zero.`,
    url: "/plans",
  },
};

const pricingFaq: FaqItem[] = [
  {
    q: `How does the ${W.signupCredit} sign-up credit work?`,
    a: `Every new account gets ${W.signupCredit} of promotional credit, without a card. It is valid ${W.signupDays} days from sign-up, one per person, and it is spent before any credit you buy. It runs ${W.creditServers} small server with the catalogue MCPs, except those that run shell commands, code or a headless browser: they wait for your first top-up. Unused promotional credit expires at the end of the ${W.signupDays} days; it has no cash value.`,
  },
  {
    q: "What exactly is charged?",
    a: `Two things. Tool calls that reach your MCP server cost ${W.per1000Calls} per 1,000, tool errors included. Compute is the active CPU time your server uses, as the box measures it: ${W.cpuHour.small} per CPU-hour on a small server; ${W.largerSizes}. Connecting a client, listing tools and pings are not charged as tool calls, but the CPU time they use is part of compute; calls TwinMCP refuses are not charged. A paused server uses no CPU time, an awake but idle one very little, and servers pause on their own after a period without activity.`,
  },
  {
    q: "What happens when my balance reaches zero?",
    a: `Tool calls are refused with HTTP 402 and a clear message pointing to the billing page, and your servers pause. Nothing is charged to a card unless you turned auto-recharge on, so there is no surprise bill. Compute that was already running when the balance hit zero can take it slightly below zero (at most ${W.overdraft}); that is taken from your next top-up. Top up and you can start your servers again.`,
  },
  {
    q: "How do top-ups work?",
    a: `From the billing page, pick ${W.presets.join(", ")} or any amount from ${W.minTopup} to ${W.maxTopup}, and pay by card through Stripe. VAT is calculated at checkout where it applies. ${FUNDED_UNLOCKS.en}`,
  },
  {
    q: "What is auto-recharge?",
    a: "An option, off by default. When your balance falls below a threshold you choose, TwinMCP tops it up with the amount you chose, on the card you saved, up to a monthly cap you set. You can change it or turn it off at any time from the billing page.",
  },
  {
    q: "Does credit expire?",
    a: `The sign-up credit expires ${W.signupDays} days after sign-up. Credit you paid for has no expiry date: it remains available while your account is open.`,
  },
  {
    q: "Is there a subscription or a monthly fee?",
    a: "Not on a self-serve account. Nothing renews and nothing is billed on a schedule. You pay when you top up, and your balance goes down with the tool calls and the compute your servers use. Companies that want us to set up and run their connectors can choose TwinMCP Managed instead, a separate offer billed monthly (see /managed).",
  },
  {
    q: "I had a Pro subscription. What happens to it?",
    a: "Pro subscriptions are being converted to credit: the unused part of your current period is added to your balance as paid credit, the subscription is cancelled so it no longer renews, and you get an email with the amounts. Your servers, MCPs and API keys stay as they are.",
  },
];

export default function PlansPage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbListSchema([
            { name: "Home", url: "/" },
            { name: "Pricing", url: "/plans" },
          ]),
          walletProductSchema({ siteUrl: SITE_URL, path: "/plans", locale: "en" }),
          faqPageSchema(pricingFaq.map((f) => ({ q: f.q, a: f.a as string }))),
        ]}
      />
      <TrackOnMount name="pricing_view" />

      {/* Hero: the offer in the H1 and the action label, then the terms line,
          so the free credit is never oversold. Left-aligned, one colour. */}
      <section className="bg-background pb-16 pt-14 md:pb-24 md:pt-20">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-x-10">
          <div className="min-w-0 lg:col-span-7">
            <h1 className="max-w-[18ch] text-5xl leading-[1.02] text-foreground sm:text-6xl lg:text-[4rem]">
              Pay as you go. <span className="whitespace-nowrap">{W.signupCredit} free</span> to
              start.
            </h1>
            <p className="mt-6 max-w-[56ch] text-lg text-muted-foreground md:text-xl">
              No subscription. You top up a prepaid balance and pay only for what your servers use:
              tool calls and active CPU time. At zero, everything stops: no surprise bills.
            </p>
            <div className="mt-10 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
              <Button asChild size="xl" className="w-full sm:w-auto">
                <Link href={"/sign-up" as Route} id="hero-cta" data-cta-location="pricing_hero">
                  Get {W.signupCredit} of free credit
                </Link>
              </Button>
              <Button asChild size="xl" variant="outline" className="w-full sm:w-auto">
                <a href="#estimator">Estimate your cost</a>
              </Button>
            </div>
            <TrustSignals
              align="start"
              className="mt-6 grid grid-cols-1 gap-x-8 gap-y-2 sm:grid-cols-[repeat(2,max-content)]"
            />
          </div>
          <SignupCreditCard className="lg:col-span-5" />
        </div>
      </section>

      {/* Price list, what the credit buys, then the estimator. */}
      <Section
        id="prices"
        className="scroll-mt-16 bg-surface-alt"
        eyebrow="Price list"
        title="Pay only for what you use"
        description={`Two meters, both in euros: tool calls and active CPU time. Top up from ${W.minTopup} when you need more.`}
      >
        <PricingExperience showCredit={false} />
      </Section>

      {/* Before and after the first top-up */}
      <Section
        eyebrow="Your account"
        title="Free credit, then pay as you go"
        description="Same prices before and after your first top-up. Funding the account lifts the limits that keep the free credit from being abused."
      >
        <ComparisonTable />
      </Section>

      {/* FAQ on the alternate band */}
      <div className="bg-surface-alt">
        <Faq
          variant="list"
          items={pricingFaq}
          eyebrow="Pricing FAQ"
          title="Pricing questions, answered"
          description="If something's not covered here, email hello@twinmcp.fr. We read everything."
          id="pricing-faq"
        />
      </div>

      {/* Final CTA: the home's closing band, the statement left, the actions
          right (never navy: a rose button on navy fails contrast). */}
      <section
        id="final-cta"
        data-sticky-cta-hide
        data-final-cta
        className="border-t border-border bg-surface-band py-20 md:py-28"
      >
        <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-x-10">
          <div className="lg:col-span-7">
            <h2 className="max-w-[20ch] text-4xl leading-[1.05] text-foreground md:text-5xl">
              Your first hosted MCP server, live in about 2 minutes.
            </h2>
            <p className="mt-5 max-w-[48ch] text-lg text-muted-foreground">
              Start with {W.signupCredit} on us. Top up only when you need more.
            </p>
          </div>
          <div className="flex flex-col gap-6 lg:col-span-5">
            <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
              <Button asChild size="xl" className="w-full sm:w-auto">
                <Link href={"/sign-up" as Route} data-cta-location="pricing_final">
                  {offerCopy("en").cta}
                </Link>
              </Button>
              <Button asChild size="xl" variant="outline" className="w-full sm:w-auto">
                <Link href={"/docs#credit" as Route}>How credit works</Link>
              </Button>
            </div>
            <TrustSignals
              align="start"
              className="grid grid-cols-1 gap-x-8 gap-y-2 sm:grid-cols-[repeat(2,max-content)]"
            />
          </div>
        </div>
      </section>
      <StickyMobileCta />
    </>
  );
}
