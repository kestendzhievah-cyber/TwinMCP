import type { Locale } from "@/lib/i18n/locales";
import { PriceTable } from "./price-table";
import { CostEstimator } from "./cost-estimator";
import { PRICE_TABLE } from "./wallet-copy";

interface PricingExperienceProps {
  locale?: Locale;
}

// The pricing block shared by /plans and /fr/tarifs: the
// public price list (and what the sign-up credit buys), then the estimator.
// The price list is read once on the server and handed to the client
// estimator, so the browser never re-derives a price from its own env.
export function PricingExperience({ locale = "en" }: PricingExperienceProps) {
  return (
    <div className="flex flex-col gap-8 md:gap-10">
      <PriceTable locale={locale} table={PRICE_TABLE} />
      <div id="estimator" className="scroll-mt-24">
        <CostEstimator locale={locale} table={PRICE_TABLE} />
      </div>
    </div>
  );
}
