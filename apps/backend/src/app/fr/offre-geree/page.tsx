import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/json-ld";
import { ManagedContent } from "@/components/marketing/managed-content";
import { breadcrumbListSchema } from "@/lib/seo/schema";
import { eurAmount } from "@/components/pricing/wallet-copy";
import { MANAGED_OFFER, MANAGED_PATHS } from "@/lib/sales/managed-offer";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://twinmcp.fr";
const PATH = MANAGED_PATHS.fr;

const TITLE = "TwinMCP Géré";
const DESCRIPTION = `Nous installons et maintenons jusqu’à ${MANAGED_OFFER.maxConnectors} connecteurs MCP pour votre entreprise (Odoo, HubSpot, Notion…) : une adresse unique pour Claude, Cursor ou VS Code, ${eurAmount(MANAGED_OFFER.includedCreditEur, "fr")} d’usage inclus, support par e-mail. ${eurAmount(MANAGED_OFFER.monthlyEur, "fr")} HT par mois. Programme partenaire pour les intégrateurs.`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: PATH,
    languages: { en: MANAGED_PATHS.en, fr: PATH, "x-default": MANAGED_PATHS.en },
  },
  openGraph: {
    type: "website",
    siteName: "TwinMCP",
    url: `${SITE_URL}${PATH}`,
    title: `${TITLE} : vos outils branchés sur Claude, installés pour vous`,
    description: DESCRIPTION,
    locale: "fr_FR",
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default function OffreGereePage() {
  return (
    <>
      <JsonLd
        data={breadcrumbListSchema([
          { name: "Accueil", url: "/fr" },
          { name: TITLE, url: PATH },
        ])}
      />
      <ManagedContent locale="fr" />
    </>
  );
}
