import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/json-ld";
import { ManagedContent } from "@/components/marketing/managed-content";
import { breadcrumbListSchema } from "@/lib/seo/schema";
import { eurAmount } from "@/components/pricing/wallet-copy";
import { MANAGED_OFFER, MANAGED_PATHS } from "@/lib/sales/managed-offer";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://twinmcp.fr";
const PATH = MANAGED_PATHS.en;

const TITLE = "TwinMCP Managed";
const DESCRIPTION = `We set up and run up to ${MANAGED_OFFER.maxConnectors} MCP connectors for your company (Odoo, HubSpot, Notion…): one address for Claude, Cursor or VS Code, ${eurAmount(MANAGED_OFFER.includedCreditEur)} of usage included, email support. ${eurAmount(MANAGED_OFFER.monthlyEur)} a month excl. VAT. Partner programme for integrators.`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: PATH,
    languages: { en: PATH, fr: MANAGED_PATHS.fr, "x-default": PATH },
  },
  openGraph: {
    type: "website",
    siteName: "TwinMCP",
    url: `${SITE_URL}${PATH}`,
    title: `${TITLE}: your tools connected to Claude, set up for you`,
    description: DESCRIPTION,
    locale: "en_US",
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default function ManagedPage() {
  return (
    <>
      <JsonLd
        data={breadcrumbListSchema([
          { name: "Home", url: "/" },
          { name: TITLE, url: PATH },
        ])}
      />
      <ManagedContent locale="en" />
    </>
  );
}
