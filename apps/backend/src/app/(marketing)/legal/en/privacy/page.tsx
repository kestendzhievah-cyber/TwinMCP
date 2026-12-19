import type { Metadata } from "next";
import Link from "next/link";
import type { Route } from "next";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How TwinMCP collects, uses, and protects your personal data. GDPR compliant.",
  alternates: {
    canonical: "/legal/en/privacy",
    languages: { en: "/legal/en/privacy", fr: "/legal/privacy" },
  },
  robots: { index: true, follow: true },
};

const LAST_UPDATED = "October 22, 2026";

// A legal document in the "Clear sky" style (docs/DESIGN.md): the title and
// the date in a sticky left column, the text on eight columns at a reading
// measure, numbered sections in the serif, ledgers and lists between hairlines,
// underlined blue links.
const LANG_SWITCH =
  "inline-flex min-h-10 shrink-0 items-center rounded-md border border-input px-3 text-sm font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";
const DOC =
  "min-w-0 max-w-[68ch] text-base leading-7 text-foreground lg:col-span-8 [&_a:focus-visible]:outline-none [&_a:focus-visible]:ring-2 [&_a:focus-visible]:ring-ring [&_a:hover]:decoration-2 [&_a]:rounded-sm [&_a]:font-medium [&_a]:text-brand [&_a]:underline [&_a]:underline-offset-4 [&_strong]:font-semibold [&_strong]:text-foreground";
const NOTE = "border-l-2 border-info pl-4 text-sm leading-6 text-foreground";
const SECTION = "mt-12 border-t border-border pt-8";
const H2 = "flex items-baseline font-display text-2xl leading-snug text-foreground sm:text-3xl";
const NUM = "w-12 shrink-0 tabular-nums";
const BODY = "mt-4 space-y-4 sm:pl-12";
const SUBSECTIONS = "mt-6 space-y-8 sm:pl-12";
const SUBSECTION = "space-y-3";
const H3 = "flex items-baseline font-display text-xl leading-snug text-foreground sm:-ml-12";
const SUBNUM = "w-12 shrink-0 tabular-nums";
const LIST = "list-disc space-y-2 pl-6 marker:text-muted-foreground";
const RULED = "divide-y divide-input border-y border-input tabular-nums [&>li]:py-3";
const LEDGER = "text-sm";
const CELL = "align-top";
const FOOTER_LINK =
  "inline-flex min-h-10 items-center rounded-sm font-medium text-brand underline underline-offset-4 hover:decoration-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

export default function PrivacyPageEn() {
  return (
    <article className="mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-20">
      <header className="border-b border-border pb-10 md:pb-14">
        <h1 className="min-w-0 max-w-[20ch] break-words text-5xl leading-[1.02] text-foreground md:text-6xl">
          Privacy Policy
        </h1>
      </header>

      <div className="grid gap-10 pt-10 md:pt-14 lg:grid-cols-12 lg:gap-x-10">
        <div className="min-w-0 lg:col-span-4">
          <div className="flex flex-wrap items-center gap-4 lg:sticky lg:top-28 lg:flex-col lg:items-start">
            <p className="text-sm text-muted-foreground">Last updated: {LAST_UPDATED}</p>
            <Link href={"/legal/privacy" as Route} className={LANG_SWITCH}>
              Français
            </Link>
          </div>
        </div>

        <div className={DOC}>
          <section className="space-y-4">
            <p className={NOTE}>
              This is an English translation provided for convenience. The{" "}
              <Link href={"/legal/privacy" as Route}>French version</Link> is the authoritative text
              and prevails in case of any discrepancy.
            </p>
            <p>
              This policy explains what data TwinMCP collects, why, who it is shared with, and how
              to exercise your rights. It applies to the twinmcp.fr site, its APIs, and the hosted
              MCP server runtime service.
            </p>
          </section>

          <section className={SECTION}>
            <h2 className={H2}>
              <span className={NUM}>1.</span> Data controller
            </h2>
            <div className={BODY}>
              <p>
                The data controller is the publisher of TwinMCP, whose full identity (name, legal
                form, address, company registration) is set out in the{" "}
                <Link href={"/legal/en/notice" as Route}>legal notice</Link>. It can be reached at{" "}
                <a href="mailto:hello@twinmcp.fr">hello@twinmcp.fr</a>.
              </p>
            </div>
          </section>

          <section className={SECTION}>
            <h2 className={H2}>
              <span className={NUM}>2.</span> Data we collect
            </h2>
            <div className={SUBSECTIONS}>
              <div className={SUBSECTION}>
                <h3 className={H3}>
                  <span className={SUBNUM}>2.1</span> Account and authentication
                </h3>
                <ul className={LIST}>
                  <li>Email address (required)</li>
                  <li>
                    Password (hashed, never stored in clear) or OAuth identifier (GitHub, Google)
                  </li>
                  <li>Unique user ID generated by Supabase Auth</li>
                  <li>Account creation date, last sign-in date</li>
                </ul>
              </div>

              <div className={SUBSECTION}>
                <h3 className={H3}>
                  <span className={SUBNUM}>2.2</span> Billing
                </h3>
                <ul className={LIST}>
                  <li>
                    Payment details (card, IBAN): processed and stored by Stripe. We never see full
                    card numbers.
                  </li>
                  <li>Plan, billing history, Stripe identifiers (customer, subscription)</li>
                  <li>Billing address and VAT number if provided</li>
                </ul>
              </div>

              <div className={SUBSECTION}>
                <h3 className={H3}>
                  <span className={SUBNUM}>2.3</span> Service usage
                </h3>
                <ul className={LIST}>
                  <li>MCP servers created, MCPs installed, associated configurations</li>
                  <li>
                    API request audit logs (method, route, status code, timestamp, key identifier)
                  </li>
                  <li>
                    Request IP address: recorded in the audit logs (which you can view in your
                    dashboard) for security and abuse detection. Rate-limiting, in contrast, is
                    applied per account, not per IP.
                  </li>
                </ul>
              </div>

              <div className={SUBSECTION}>
                <h3 className={H3}>
                  <span className={SUBNUM}>2.4</span> Analytics and monitoring
                </h3>
                <ul className={LIST}>
                  <li>
                    Product events (PostHog): page views, clicks on the main buttons, sign-up funnel
                    steps
                  </li>
                  <li>
                    Advertising measurement (Google Ads), only with your consent: arrival on the
                    site from one of our ads, sign-up, demo request, subscription. To match these
                    actions to the ad, your email address is sent to Google as a SHA-256 hash, never
                    in clear
                  </li>
                  <li>Application errors (Sentry): stack traces, browser, URL</li>
                  <li>Infrastructure metrics (Axiom): latency, HTTP codes, throughput</li>
                </ul>
              </div>
            </div>
          </section>

          <section className={SECTION}>
            <h2 className={H2}>
              <span className={NUM}>3.</span> Why we process this data
            </h2>
            <div className={BODY}>
              <Table
                className={LEDGER}
                containerClassName="rounded-none border-0 border-y border-input bg-transparent"
              >
                <TableHeader>
                  <TableRow>
                    <TableHead>Purpose</TableHead>
                    <TableHead>Legal basis (GDPR art. 6)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell className={CELL}>
                      Providing the service (account, MCP runtime)
                    </TableCell>
                    <TableCell className={CELL}>Performance of the contract</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className={CELL}>Billing and payment</TableCell>
                    <TableCell className={CELL}>
                      Performance of the contract + legal obligation (accounting)
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className={CELL}>Security, anti-abuse, rate-limiting</TableCell>
                    <TableCell className={CELL}>Legitimate interest</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className={CELL}>Product analytics, service improvement</TableCell>
                    <TableCell className={CELL}>
                      Legitimate interest (anonymized) / Consent
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className={CELL}>
                      Measuring the effectiveness of our ads (Google Ads)
                    </TableCell>
                    <TableCell className={CELL}>Consent</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className={CELL}>
                      Transactional emails (confirmation, alerts)
                    </TableCell>
                    <TableCell className={CELL}>Performance of the contract</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className={CELL}>Newsletter or marketing emails</TableCell>
                    <TableCell className={CELL}>
                      Consent (opt-in, unsubscribe at any time)
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </section>

          <section className={SECTION}>
            <h2 className={H2}>
              <span className={NUM}>4.</span> Who we share with
            </h2>
            <div className={BODY}>
              <p>
                We have never sold and will never sell your data. It is shared only with the
                technical sub-processors needed to operate the service:
              </p>
              <Table
                className={LEDGER}
                containerClassName="rounded-none border-0 border-y border-input bg-transparent"
              >
                <TableHeader>
                  <TableRow>
                    <TableHead>Sub-processor</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Location</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell className={`${CELL} font-medium`}>Supabase</TableCell>
                    <TableCell className={CELL}>Database, authentication</TableCell>
                    <TableCell className={CELL}>EU / US (depending on chosen region)</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className={`${CELL} font-medium`}>Stripe</TableCell>
                    <TableCell className={CELL}>Payment processing</TableCell>
                    <TableCell className={CELL}>EU / US</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className={`${CELL} font-medium`}>Upstash</TableCell>
                    <TableCell className={CELL}>Cache, rate-limiting, task queue</TableCell>
                    <TableCell className={CELL}>EU / US</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className={`${CELL} font-medium`}>OpenAI</TableCell>
                    <TableCell className={CELL}>
                      Generating embeddings for document indexing and search
                    </TableCell>
                    <TableCell className={CELL}>United States</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className={`${CELL} font-medium`}>Resend</TableCell>
                    <TableCell className={CELL}>Sending transactional emails</TableCell>
                    <TableCell className={CELL}>EU</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className={`${CELL} font-medium`}>Sentry</TableCell>
                    <TableCell className={CELL}>
                      Error monitoring (no cookie, no session recording)
                    </TableCell>
                    <TableCell className={CELL}>EU</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className={`${CELL} font-medium`}>PostHog</TableCell>
                    <TableCell className={CELL}>Product analytics</TableCell>
                    <TableCell className={CELL}>EU (EU region)</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className={`${CELL} font-medium`}>
                      Google (Google Ireland Ltd)
                    </TableCell>
                    <TableCell className={CELL}>
                      Advertising conversion measurement (Google Ads), after consent
                    </TableCell>
                    <TableCell className={CELL}>EU / US</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className={`${CELL} font-medium`}>Axiom</TableCell>
                    <TableCell className={CELL}>Infrastructure logs</TableCell>
                    <TableCell className={CELL}>EU</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className={`${CELL} font-medium`}>Site host</TableCell>
                    <TableCell className={CELL}>
                      Hosting of the application server (full identity in the legal notice)
                    </TableCell>
                    <TableCell className={CELL}>EU</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
              <p>
                Where a transfer outside the EU is necessary, it is governed by the Standard
                Contractual Clauses (SCCs) approved by the European Commission.
              </p>
            </div>
          </section>

          <section className={SECTION}>
            <h2 className={H2}>
              <span className={NUM}>5.</span> Retention
            </h2>
            <div className={BODY}>
              <ul className={RULED}>
                <li>
                  <strong>Active account:</strong> for as long as the account exists.
                </li>
                <li>
                  <strong>Account deletion:</strong> immediate: account, servers, keys, and
                  authentication identity are deleted. Audit logs kept for security and our legal
                  obligations are anonymized (user identifier and IP address removed).
                </li>
                <li>
                  <strong>Billing data:</strong> 10 years (French accounting obligation).
                </li>
                <li>
                  <strong>Technical logs:</strong> 90 days.
                </li>
                <li>
                  <strong>Analytics cookies:</strong> 13 months maximum.
                </li>
                <li>
                  <strong>Advertising cookies:</strong> 13 months maximum.
                </li>
              </ul>
            </div>
          </section>

          <section className={SECTION}>
            <h2 className={H2}>
              <span className={NUM}>6.</span> Cookies
            </h2>
            <div className={BODY}>
              <p>We use a minimal number of cookies:</p>
              <ul className={RULED}>
                <li>
                  <strong>Supabase session</strong> (essential): keeps you signed in.
                </li>
                <li>
                  <strong>PostHog</strong> (analytics): set only after your consent.
                </li>
                <li>
                  <strong>Google Ads</strong> (advertising): set only after your consent, to measure
                  the visits and sign-ups that come from our ads.
                </li>
                <li>
                  <strong>Preferences</strong> (light/dark theme, language): stored in localStorage,
                  never sent to the server.
                </li>
              </ul>
            </div>
          </section>

          <section className={SECTION}>
            <h2 className={H2}>
              <span className={NUM}>7.</span> Your rights (GDPR)
            </h2>
            <div className={BODY}>
              <p>Under the General Data Protection Regulation, you have the following rights:</p>
              <ul className={RULED}>
                <li>
                  <strong>Access:</strong> receive a copy of your data.
                </li>
                <li>
                  <strong>Rectification:</strong> correct inaccurate data.
                </li>
                <li>
                  <strong>Erasure:</strong> request deletion (&quot;right to be forgotten&quot;).
                </li>
                <li>
                  <strong>Portability:</strong> receive your data in a structured format.
                </li>
                <li>
                  <strong>Objection:</strong> object to processing based on our legitimate interest.
                </li>
                <li>
                  <strong>Restriction:</strong> temporarily restrict processing.
                </li>
                <li>
                  <strong>Complaint:</strong> lodge a complaint with the CNIL (French supervisory
                  authority).
                </li>
              </ul>
              <p>
                You can exercise your right to erasure directly from{" "}
                <strong>Settings → Delete account</strong>: this deletes your account, servers,
                keys, and authentication identity, and anonymizes your audit logs. For the other
                rights (access, portability, rectification, objection, restriction), write to{" "}
                <a href="mailto:hello@twinmcp.fr">hello@twinmcp.fr</a>; we respond within 30 days.
              </p>
            </div>
          </section>

          <section className={SECTION}>
            <h2 className={H2}>
              <span className={NUM}>8.</span> Security
            </h2>
            <div className={BODY}>
              <p>
                We apply industry-standard technical and organizational measures: TLS encryption in
                transit, encryption at rest, password hashing (bcrypt via Supabase), Postgres RLS
                isolation, audit logs, and least-privilege access control.
              </p>
              <p>
                In the event of a data breach likely to result in a high risk to your rights and
                freedoms, we will notify you without undue delay (GDPR art. 34) and inform the CNIL
                within 72 hours (GDPR art. 33).
              </p>
            </div>
          </section>

          <section className={SECTION}>
            <h2 className={H2}>
              <span className={NUM}>9.</span> Minors
            </h2>
            <div className={BODY}>
              <p>
                The service is not intended for minors. In France, processing the data of a child
                under 15 requires the consent of a holder of parental authority (art. 45 of the
                French Data Protection Act). We do not knowingly collect data concerning children
                under 15; if you believe this is the case, contact us for immediate deletion.
              </p>
            </div>
          </section>

          <section className={SECTION}>
            <h2 className={H2}>
              <span className={NUM}>10.</span> Changes to this policy
            </h2>
            <div className={BODY}>
              <p>
                This policy may change. Material changes are notified by email at least 30 days
                before they take effect. A version history is available on request.
              </p>
            </div>
          </section>

          <section className={SECTION}>
            <h2 className={H2}>
              <span className={NUM}>11.</span> Contact
            </h2>
            <div className={BODY}>
              <p>
                Any question about this policy:{" "}
                <a href="mailto:hello@twinmcp.fr">hello@twinmcp.fr</a>.
              </p>
            </div>
          </section>
        </div>

        <footer className="flex min-w-0 flex-wrap items-center gap-x-6 border-t border-border pt-6 text-sm lg:col-span-8 lg:col-start-5">
          <Link href={"/legal/en/terms" as Route} className={FOOTER_LINK}>
            Terms of Service
          </Link>
        </footer>
      </div>
    </article>
  );
}
