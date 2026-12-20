// The one rule for promo credit, shared by the ledger, the meters, the
// notices and the admin views: a promo with no expiry date never expires;
// otherwise it is dead from expires_at on, even before the expiry job
// writes it off.

interface PromoFields {
  promoMicros: number;
  promoExpiresAt: Date | null;
}

export function isPromoExpired(s: Pick<PromoFields, "promoExpiresAt">, now: Date): boolean {
  return s.promoExpiresAt !== null && s.promoExpiresAt.getTime() <= now.getTime();
}

export function effectivePromoMicros(s: PromoFields, now: Date): number {
  return isPromoExpired(s, now) ? 0 : Math.max(0, s.promoMicros);
}

/** Total spendable balance: paid plus promo while unexpired. */
export function totalMicrosOf(s: PromoFields & { paidMicros: number }, now: Date): number {
  return s.paidMicros + effectivePromoMicros(s, now);
}
