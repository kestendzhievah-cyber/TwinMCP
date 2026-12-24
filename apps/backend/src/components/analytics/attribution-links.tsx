"use client";

import { useEffect } from "react";
import { readAttribution, withAttribution } from "@/lib/analytics/attribution";
import { parseRef, refValue } from "@/lib/affiliates/program";

// Carries the landing URL's campaign keys (utm_*, gclid, ref) onto the links
// that lead to sign-up, pricing and onboarding, so the sign-up form can save
// them on the new account (users.metadata.attribution) and the checkout can pass
// them to Stripe.
//
// CNIL: nothing is stored on the device (no cookie, no localStorage); the keys
// only travel in the URL the visitor is already on. No consent is needed.

/** Pages whose links should carry the attribution keys. */
export const ATTRIBUTION_TARGET_PATHS = [
  "/sign-up",
  "/fr/inscription",
  "/plans",
  "/fr/tarifs",
  "/onboarding",
] as const;

/** True for a same-origin link to one of ATTRIBUTION_TARGET_PATHS. */
export function isAttributionTarget(anchor: HTMLAnchorElement): boolean {
  const raw = anchor.getAttribute("href");
  if (!raw || raw.startsWith("#")) return false;
  try {
    const url = new URL(raw, window.location.href);
    if (url.origin !== window.location.origin) return false;
    const path = url.pathname.replace(/\/+$/, "") || "/";
    return ATTRIBUTION_TARGET_PATHS.some((p) => path === p || path.startsWith(`${p}/`));
  } catch {
    return false;
  }
}

// The app itself: an affiliate code has no use there.
const REF_STOPS_AT = ["/api", "/auth", "/dashboard", "/legal", "/sign-in", "/fr/connexion"];

/** A same-origin link to another public page. */
function isPublicPage(anchor: HTMLAnchorElement): boolean {
  const raw = anchor.getAttribute("href");
  if (!raw || raw.startsWith("#")) return false;
  try {
    const url = new URL(raw, window.location.href);
    if (url.origin !== window.location.origin) return false;
    return !REF_STOPS_AT.some((p) => url.pathname === p || url.pathname.startsWith(`${p}/`));
  } catch {
    return false;
  }
}

/**
 * The attributed href for a link, or null when it stays as it is. Links to a
 * target page carry every key. Other public pages carry only `ref`, so an
 * affiliate keeps the referral when the visitor reads a few pages before
 * signing up (lib/affiliates), without repeating the campaign keys.
 */
export function attributedHref(
  anchor: HTMLAnchorElement,
  search: string = window.location.search
): string | null {
  const attribution = readAttribution(search);
  const raw = anchor.getAttribute("href");
  if (!attribution || !raw) return null;
  if (isAttributionTarget(anchor)) return withAttribution(raw, attribution);
  if (!attribution.ref || !isPublicPage(anchor)) return null;
  // Returned even when the DOM href already has it: the header's click handler
  // must still re-route, because <Link> navigates with its own href prop.
  return withAttribution(raw, { ref: attribution.ref });
}

/**
 * A Stripe Payment Link (the managed offer) with the affiliate code as its
 * client_reference_id, or null. Stripe shows it on the payment, so the partner
 * who sent the client is known. Stripe accepts letters, digits, - and _ only.
 */
export function referencedPaymentHref(
  anchor: HTMLAnchorElement,
  search: string = window.location.search
): string | null {
  const raw = anchor.getAttribute("href");
  if (!raw?.startsWith("https://buy.stripe.com/")) return null;
  const ref = parseRef(new URLSearchParams(search).get("ref"));
  if (!ref) return null;
  const url = new URL(raw);
  url.searchParams.set(
    "client_reference_id",
    `aff_${refValue(ref.code, ref.platform).replace(".", "_")}`
  );
  return url.toString();
}

/**
 * Rewrites the href of every target link on the page (covers middle-click,
 * "open in new tab" and copied links). A plain left click on a Next.js <Link>
 * navigates with its React `href` prop instead of the DOM attribute, so the
 * marketing header's delegated click handler re-routes those through
 * attributedHref(). Renders no DOM; a no-op on organic visits.
 */
export function AttributionLinks() {
  useEffect(() => {
    const attribution = readAttribution(window.location.search);
    if (!attribution) return;

    const rewrite = () => {
      document.querySelectorAll<HTMLAnchorElement>("a[href]").forEach((a) => {
        const next = attributedHref(a);
        if (next && next !== a.getAttribute("href")) a.setAttribute("href", next);
      });
    };

    rewrite();
    // Late-mounting links (suspended sections, menus rendered on demand).
    let queued = false;
    const observer = new MutationObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        rewrite();
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  return null;
}
