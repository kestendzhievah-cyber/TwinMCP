import type { Metadata } from "next";
import Link from "next/link";
import type { Route } from "next";
import { EDITEUR, HEBERGEUR } from "@/lib/legal/entity";

export const metadata: Metadata = {
  title: "Mentions légales",
  description:
    "Mentions légales de TwinMCP : éditeur, directeur de la publication, hébergeur et contact, conformément à la loi pour la confiance dans l'économie numérique (LCEN).",
  alternates: {
    canonical: "/legal/mentions-legales",
    languages: { fr: "/legal/mentions-legales", en: "/legal/en/notice" },
  },
  robots: { index: true, follow: true },
};

const LAST_UPDATED = "20 septembre 2026";

// A legal document in the "Clear sky" style (docs/DESIGN.md): the title and
// the date in a sticky left column, the text on eight columns at a reading
// measure, numbered sections in the serif, ledgers and lists between hairlines,
// underlined blue links.
const LANG_SWITCH =
  "inline-flex min-h-10 shrink-0 items-center rounded-md border border-input px-3 text-sm font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";
const DOC =
  "min-w-0 max-w-[68ch] text-base leading-7 text-foreground lg:col-span-8 [&_a:focus-visible]:outline-none [&_a:focus-visible]:ring-2 [&_a:focus-visible]:ring-ring [&_a:hover]:decoration-2 [&_a]:rounded-sm [&_a]:font-medium [&_a]:text-brand [&_a]:underline [&_a]:underline-offset-4 [&_strong]:font-semibold [&_strong]:text-foreground";
const SECTION = "mt-12 border-t border-border pt-8";
const H2 = "flex items-baseline font-display text-2xl leading-snug text-foreground sm:text-3xl";
const NUM = "w-12 shrink-0 tabular-nums";
const BODY = "mt-4 space-y-4 sm:pl-12";
const LEDGER = "divide-y divide-input border-y border-input tabular-nums";
const LEDGER_ROW = "grid gap-x-6 gap-y-1 py-3 sm:grid-cols-[8rem_1fr] sm:items-baseline";
const LEDGER_TERM = "text-sm font-medium text-muted-foreground";
const FOOTER_LINK =
  "inline-flex min-h-10 items-center rounded-sm font-medium text-brand underline underline-offset-4 hover:decoration-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

export default function MentionsLegalesPage() {
  return (
    <article className="mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-20">
      <header className="border-b border-border pb-10 md:pb-14">
        <h1 className="min-w-0 max-w-[20ch] break-words text-5xl leading-[1.02] text-foreground md:text-6xl">
          Mentions légales
        </h1>
      </header>

      <div className="grid gap-10 pt-10 md:pt-14 lg:grid-cols-12 lg:gap-x-10">
        <div className="min-w-0 lg:col-span-4">
          <div className="flex flex-wrap items-center gap-4 lg:sticky lg:top-28 lg:flex-col lg:items-start">
            <p className="text-sm text-muted-foreground">Dernière mise à jour : {LAST_UPDATED}</p>
            <Link href={"/legal/en/notice" as Route} className={LANG_SWITCH}>
              English
            </Link>
          </div>
        </div>

        <div className={DOC}>
          <section className="space-y-4">
            <p>
              Conformément à l’article 6-III de la loi n° 2004-575 du 21 juin 2004 pour la confiance
              dans l’économie numérique (LCEN), les informations suivantes sont portées à la
              connaissance des utilisateurs du site twinmcp.fr.
            </p>
          </section>

          <section className={SECTION}>
            <h2 className={H2}>
              <span className={NUM}>1.</span> Éditeur du site
            </h2>
            <div className={BODY}>
              <dl className={LEDGER}>
                <div className={LEDGER_ROW}>
                  <dt className={LEDGER_TERM}>Dénomination</dt>
                  <dd>{EDITEUR.denomination}</dd>
                </div>
                <div className={LEDGER_ROW}>
                  <dt className={LEDGER_TERM}>Forme juridique</dt>
                  <dd>{EDITEUR.formeJuridique}</dd>
                </div>
                <div className={LEDGER_ROW}>
                  <dt className={LEDGER_TERM}>Adresse</dt>
                  <dd>{EDITEUR.adresse}</dd>
                </div>
                <div className={LEDGER_ROW}>
                  <dt className={LEDGER_TERM}>
                    N° d’immatriculation (EIK, registre du commerce bulgare)
                  </dt>
                  <dd>{EDITEUR.immatriculation}</dd>
                </div>
                <div className={LEDGER_ROW}>
                  <dt className={LEDGER_TERM}>Capital social</dt>
                  <dd>{EDITEUR.capital}</dd>
                </div>
                <div className={LEDGER_ROW}>
                  <dt className={LEDGER_TERM}>TVA intracommunautaire</dt>
                  <dd>{EDITEUR.tva}</dd>
                </div>
                <div className={LEDGER_ROW}>
                  <dt className={LEDGER_TERM}>Contact</dt>
                  <dd>
                    <a href={`mailto:${EDITEUR.email}`}>{EDITEUR.email}</a>
                  </dd>
                </div>
              </dl>
            </div>
          </section>

          <section className={SECTION}>
            <h2 className={H2}>
              <span className={NUM}>2.</span> Directeur de la publication
            </h2>
            <div className={BODY}>
              <p>{EDITEUR.directeurPublication}</p>
            </div>
          </section>

          <section className={SECTION}>
            <h2 className={H2}>
              <span className={NUM}>3.</span> Hébergeur
            </h2>
            <div className={BODY}>
              <dl className={LEDGER}>
                <div className={LEDGER_ROW}>
                  <dt className={LEDGER_TERM}>Nom</dt>
                  <dd>{HEBERGEUR.nom}</dd>
                </div>
                <div className={LEDGER_ROW}>
                  <dt className={LEDGER_TERM}>Adresse</dt>
                  <dd>{HEBERGEUR.adresse}</dd>
                </div>
                <div className={LEDGER_ROW}>
                  <dt className={LEDGER_TERM}>Téléphone</dt>
                  <dd>{HEBERGEUR.telephone}</dd>
                </div>
              </dl>
            </div>
          </section>

          <section className={SECTION}>
            <h2 className={H2}>
              <span className={NUM}>4.</span> Propriété intellectuelle
            </h2>
            <div className={BODY}>
              <p>
                L’ensemble des contenus du site (textes, éléments graphiques, logo, code) est, sauf
                mention contraire, la propriété de l’éditeur ou fait l’objet d’une autorisation
                d’usage. Toute reproduction ou représentation, totale ou partielle, sans
                autorisation préalable, est interdite. Les marques et logos de tiers cités restent
                la propriété de leurs titulaires respectifs.
              </p>
            </div>
          </section>

          <section className={SECTION}>
            <h2 className={H2}>
              <span className={NUM}>5.</span> Données personnelles
            </h2>
            <div className={BODY}>
              <p>
                Le traitement de tes données personnelles est décrit dans notre{" "}
                <Link href={"/legal/privacy" as Route}>politique de confidentialité</Link>, qui
                précise les finalités, les bases légales, les durées de conservation et la manière
                d’exercer tes droits (accès, rectification, effacement, portabilité, opposition,
                limitation) ainsi que ton droit de réclamation auprès de la CNIL.
              </p>
            </div>
          </section>

          <section className={SECTION}>
            <h2 className={H2}>
              <span className={NUM}>6.</span> Règlement des litiges (plateforme ODR)
            </h2>
            <div className={BODY}>
              <p>
                Conformément au règlement (UE) n° 524/2013, la Commission européenne met à
                disposition une plateforme de règlement en ligne des litiges (RLL), accessible à
                l'adresse :
              </p>
              <p>
                <a
                  href="https://ec.europa.eu/consumers/odr"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={FOOTER_LINK}
                >
                  https://ec.europa.eu/consumers/odr
                </a>
              </p>
              <p className="text-sm text-muted-foreground">
                Cette plateforme permet aux consommateurs de soumettre des réclamations liées à des
                contrats conclus en ligne, sans passer par les tribunaux.
              </p>
            </div>
          </section>

          <section className={SECTION}>
            <h2 className={H2}>
              <span className={NUM}>7.</span> Contact
            </h2>
            <div className={BODY}>
              <p>
                Pour toute question relative au site ou à ces mentions :{" "}
                <a href={`mailto:${EDITEUR.email}`}>{EDITEUR.email}</a>.
              </p>
            </div>
          </section>
        </div>

        <footer className="flex min-w-0 flex-wrap items-center gap-x-6 border-t border-border pt-6 text-sm lg:col-span-8 lg:col-start-5">
          <Link href={"/legal/privacy" as Route} className={FOOTER_LINK}>
            Politique de confidentialité
          </Link>
          <Link href={"/legal/terms" as Route} className={FOOTER_LINK}>
            Conditions d’utilisation
          </Link>
        </footer>
      </div>
    </article>
  );
}
