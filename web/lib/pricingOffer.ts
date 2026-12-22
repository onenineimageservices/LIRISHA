// Per-service offer / discount logic for CMS pricing tiers.
//
// A tier may carry (all optional, backward compatible with legacy CMS
// records that have none of these fields):
//   offerEnabled: boolean
//   offerType: "percentage" | "dollar"
//   offerValue: number   (percent points, or dollars off per image)
//   offerLabel: string   (optional, e.g. "Launch Offer")
//
// The base rate is parsed from the tier price label (e.g. "From $12.00 /
// image"). An enabled offer is only honoured when it is valid against that
// base rate; invalid offers are ignored on the public page and blocked in
// admin save validation, so a wrong price is never silently shown.

export type OfferType = "percentage" | "dollar";

export interface TierOfferFields {
  price?: unknown;
  offerEnabled?: unknown;
  offerType?: unknown;
  offerValue?: unknown;
  offerLabel?: unknown;
}

export interface ResolvedOffer {
  enabled: boolean;
  valid: boolean;
  type: OfferType;
  value: number;
  label: string;
  baseRate: number | null;
  effectiveRate: number | null;
  badgeText: string;
  error: string | null;
}

export function parseTierRate(price: unknown): number | null {
  if (typeof price !== "string") return null;
  const match = price.match(/\d[\d,]*(?:\.\d+)?/);
  if (!match) return null;
  const rate = Number(match[0].replace(/,/g, ""));
  return Number.isFinite(rate) && rate > 0 ? rate : null;
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatRate(value: number): string {
  return `$${roundMoney(value).toFixed(2)}`;
}

function normalizeOfferType(value: unknown): OfferType {
  return value === "dollar" ? "dollar" : "percentage";
}

function normalizeOfferValue(value: unknown): number {
  const num = typeof value === "number" ? value : Number(value);
  return Number.isFinite(num) ? num : NaN;
}

/**
 * Validate an enabled offer. Returns an error message, or null when the
 * offer is disabled or valid.
 */
export function validateOffer(tier: TierOfferFields): string | null {
  if (!tier || tier.offerEnabled !== true) return null;
  const baseRate = parseTierRate(tier.price);
  if (baseRate === null) {
    return "Offer needs a numeric price label (e.g. \"From $12.00 / image\") to discount.";
  }
  const type = normalizeOfferType(tier.offerType);
  const value = normalizeOfferValue(tier.offerValue);
  if (!Number.isFinite(value) || value <= 0) {
    return type === "percentage"
      ? "Offer percentage must be greater than 0."
      : "Offer dollar amount must be greater than $0.";
  }
  if (type === "percentage" && value >= 100) {
    return "Offer percentage must be less than 100%.";
  }
  if (type === "dollar" && value >= baseRate) {
    return `Offer dollar amount must be less than the base price (${formatRate(baseRate)}).`;
  }
  return null;
}

export function resolveOffer(tier: TierOfferFields): ResolvedOffer {
  const baseRate = parseTierRate(tier?.price);
  const enabled = Boolean(tier) && tier.offerEnabled === true;
  const type = normalizeOfferType(tier?.offerType);
  const value = normalizeOfferValue(tier?.offerValue);
  const label =
    typeof tier?.offerLabel === "string" ? tier.offerLabel.trim() : "";
  const error = validateOffer(tier || {});
  const valid = enabled && error === null && baseRate !== null;

  let effectiveRate: number | null = baseRate;
  if (valid && baseRate !== null) {
    effectiveRate =
      type === "percentage"
        ? roundMoney(baseRate * (1 - value / 100))
        : roundMoney(baseRate - value);
    // A tiny base rate with a large percent can round to $0.00; keep a
    // one-cent floor so the calculator never quotes free work.
    if (effectiveRate <= 0) effectiveRate = 0.01;
  }

  const badgeText = !valid
    ? ""
    : type === "percentage"
      ? `${Number.isInteger(value) ? value : roundMoney(value)}% OFF`
      : `${formatRate(value)} OFF`;

  return {
    enabled,
    valid,
    type,
    value,
    label,
    baseRate,
    effectiveRate,
    badgeText,
    error,
  };
}
