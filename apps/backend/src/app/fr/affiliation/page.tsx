import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/json-ld";
import { AffiliateContent } from "@/components/marketing/affiliate-content";
import { breadcrumbListSchema } from "@/lib/seo/schema";
import { AFFILIATE, AFFILIATE_PATHS } from "@/lib/affiliates/program";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://twinmcp.fr";
const PATH = AFFILIATE_PATHS.fr;

const TITLE = "Programme d’affiliation";
const DESCRIPTION = `Recommandez TwinMCP et gagnez ${AFFILIATE.commissionPct} % en argent sur chaque recharge des personnes inscrites grâce à vous, sans limite de durée. Versement par virement.`;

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
    locale: "fr_FR",
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default function AffiliationPage() {
  return (
    <>
      <JsonLd
        data={breadcrumbListSchema([
          { name: "Accueil", url: "/fr" },
          { name: TITLE, url: PATH },
        ])}
      />
      <AffiliateContent locale="fr" />
    </>
  );
}
