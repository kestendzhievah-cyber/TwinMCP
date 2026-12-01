// Single source of truth for the site's legal identity (LCEN art. 6-III).
//
// These fields are rendered on BOTH the French "Mentions légales"
// (/legal/mentions-legales) and the English "Legal notice" (/legal/en/notice),
// so they only need to be filled once. The publisher is a Bulgarian EOOD
// (single-member limited liability company), so the registration number is an
// EIK/UIC from the Bulgarian Commercial Register — not a French SIREN.
// Replace every [ … ] placeholder with the real values before relying on the
// pages: until then, the legal notice is not juridically complete.
// `email` is already a live address.
//
// 🔴 ACTION REQUIRED: Sofia — remplacer les 6 valeurs [BRACKETS] ci-dessous
// avant mise en prod. Puis commit + push.
export const EDITEUR = {
  denomination: "[TwinMCP EOOD]",                          // 🔴 Sofia: dénomination exacte EOOD
  formeJuridique: "EOOD (ЕООД) — société unipersonnelle à responsabilité limitée de droit bulgare",
  adresse: "[ul. Vitosha 42, 1000 Sofia, Bulgarie]",       // 🔴 Sofia: adresse siège Bulgarie
  immatriculation: "[123456789]",                           // 🔴 Sofia: n° EIK (9-10 chiffres)
  capital: "[10000 BGN]",                                   // 🔴 Sofia: capital social (ex: 10000 BGN ≈ 5k€)
  tva: "[BG123456789]",                                     // 🔴 Sofia: n° TVA intracommunautaire BGxxxxxxxxx
  directeurPublication: "[Sofia Kestendzhieva]",            // 🔴 Sofia: nom gérant / directeur publication
  email: "hello@twinmcp.fr",
} as const;

// VPS provider running twinmcp.fr (via Dokploy). Entity per Hostinger's
// universal terms of service and the Cyprus company register (HE 301365).
// Double-check against a Hostinger invoice: EU customers are sometimes
// contracted by UAB "Hostinger", Jonavos g. 60C, 44192 Kaunas, Lituanie.
export const HEBERGEUR = {
  nom: "Hostinger International Ltd",
  adresse: "61 Lordou Vironos str., 6023 Larnaca, Chypre",
  telephone: "+370 645 03378",
} as const;
