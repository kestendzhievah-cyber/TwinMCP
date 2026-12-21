---
"@twinmcp/backend": patch
---

Add the managed offer page for companies, `/managed` and `/fr/offre-geree`: TwinMCP sets up and runs up to three connectors on the client's account, with a monthly usage credit and email support, billed monthly through Stripe Payment Links. The page also describes the partner programme for integrators and agencies. Every number comes from `lib/sales/managed-offer.ts` and the public wallet prices. The footer links to it, and the pricing FAQ now says that the self-serve account has no subscription while the managed offer is billed monthly. The self-serve wallet is unchanged.
