import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/json-ld";
import { AffiliateContent } from "@/components/marketing/affiliate-content";
import { breadcrumbListSchema } from "@/lib/seo/schema";
import { AFFILIATE, AFFILIATE_PATHS } from "@/lib/affiliates/program";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://twinmcp.fr";
const PATH = AFFILIATE_PATHS.en;

const TITLE = "Affiliate programme";
const DESCRIPTION = `Recommend TwinMCP and earn ${AFFILIATE.commissionPct}% in cash on every top-up of the people you refer, with no time limit. Paid by bank transfer.`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: PATH,
    languages: {
      en: AFFILIATE_PATHS.en,
      fr: AFFILIATE_PATHS.fr,
      "x-default": AFFILIATE_PATHS.en,
    },
  },
  openGraph: {
    type: "website",
    siteName: "TwinMCP",
    url: `${SITE_URL}${PATH}`,
    title: TITLE,
    description: DESCRIPTION,
    locale: "en_US",
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default function AffiliatesPage() {
  return (
    <>
      <JsonLd
        data={breadcrumbListSchema([
          { name: "Home", url: "/" },
          { name: TITLE, url: PATH },
        ])}
      />
      <AffiliateContent locale="en" />
    </>
  );
}
