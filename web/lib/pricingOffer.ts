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


// ---------- Shared pricing calculator (admin preview + public) ----------
//
// One calculation used by BOTH the admin Pricing Calculator Preview and
// the public "Calculate Your Studio Savings" estimator, so the two can
// never diverge. Order matches the long-standing public formula:
//   effective (after-offer) rate x (1 - volume discount) x (rush ? 1.2 : 1)
//   final monthly total rounded to whole dollars.
// Breakdown rows are cent-accurate and always sum to that final total:
//   Base Total - Offer Discount - Volume Discount + Rush Fee = Final Total

export interface VolumePreset {
  id?: string;
  count: number;
  label: string;
  /** Discount as a fraction (0.1 = 10%). */
  discount: number;
  discountPercent?: number;
  labelSuffix?: string;
}

export interface DeliveryOption {
  id: string;
  name: string;
  note: string;
  feePercent: number;
}

export interface CalculatorVolumeSetting {
  id: string;
  count: number;
  discountPercent: number;
  labelSuffix?: string;
}

export interface CalculatorSettings {
  volumeOptions: CalculatorVolumeSetting[];
  deliveryOptions: DeliveryOption[];
  defaultVolumeId: string;
  defaultDeliveryId: string;
  savingsPercent: number;
}

export interface ResolvedCalculatorSettings {
  volumeOptions: (VolumePreset & { id: string; discountPercent: number })[];
  deliveryOptions: DeliveryOption[];
  defaultVolumeId: string;
  defaultDeliveryId: string;
  savingsPercent: number;
}

export const DEFAULT_CALCULATOR_SETTINGS: CalculatorSettings = {
  volumeOptions: [
    { id: "vol-250", count: 250, discountPercent: 0 },
    { id: "vol-1000", count: 1000, discountPercent: 10 },
    { id: "vol-2500", count: 2500, discountPercent: 18 },
    { id: "vol-5000", count: 5000, discountPercent: 25, labelSuffix: "+" },
  ],
  deliveryOptions: [
    { id: "delivery-standard", name: "24h Standard", note: "Included in base rate", feePercent: 0 },
    { id: "delivery-express", name: "12h Express", note: "+20% rush fee", feePercent: 20 },
  ],
  defaultVolumeId: "vol-1000",
  defaultDeliveryId: "delivery-standard",
  savingsPercent: 105,
};

export function formatVolumeLabel(count: number, labelSuffix?: string): string {
  const suffix = typeof labelSuffix === "string" ? labelSuffix.trim() : "";
  return `${count.toLocaleString("en-US")}${suffix} / mo`;
}

function toFiniteNumber(value: unknown): number {
  const num = typeof value === "number" ? value : Number(value);
  return Number.isFinite(num) ? num : NaN;
}

function cleanId(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

/**
 * Strict validation for admin save. Returns the first error, or null.
 * Raw values may be strings while the admin is typing.
 */
export function validateCalculatorSettings(raw: any): string | null {
  if (!raw || typeof raw !== "object") return "Calculator settings are missing.";
  const volumes = Array.isArray(raw.volumeOptions) ? raw.volumeOptions : [];
  if (volumes.length === 0) return "Add at least one monthly volume option.";
  const seenCounts = new Set<number>();
  for (let i = 0; i < volumes.length; i++) {
    const count = toFiniteNumber(volumes[i]?.count);
    const discount = toFiniteNumber(volumes[i]?.discountPercent);
    if (!Number.isInteger(count) || count <= 0)
      return `Volume option #${i + 1}: images/month must be a whole number greater than 0.`;
    if (seenCounts.has(count))
      return `Volume option #${i + 1}: ${count.toLocaleString()} images/month is already used. Each volume must be unique.`;
    seenCounts.add(count);
    if (!Number.isFinite(discount) || discount < 0 || discount >= 100)
      return `Volume option #${i + 1}: discount must be 0% or more and less than 100%.`;
  }
  const deliveries = Array.isArray(raw.deliveryOptions) ? raw.deliveryOptions : [];
  if (deliveries.length === 0) return "Add at least one delivery option.";
  for (let i = 0; i < deliveries.length; i++) {
    const name = typeof deliveries[i]?.name === "string" ? deliveries[i].name.trim() : "";
    const fee = toFiniteNumber(deliveries[i]?.feePercent);
    if (!name) return `Delivery option #${i + 1}: name cannot be empty.`;
    if (!Number.isFinite(fee) || fee < 0 || fee > 200)
      return `Delivery option #${i + 1}: fee must be between 0% and 200%.`;
  }
  const savings = toFiniteNumber(raw.savingsPercent);
  if (!Number.isFinite(savings) || savings < 0)
    return "Savings vs in-house must be 0% or more.";
  return null;
}

/**
 * Safe resolution for public rendering + admin preview: invalid entries
 * are dropped, empty lists fall back to the defaults, and a deleted
 * default falls back to the first remaining option. Legacy records with
 * no calculatorSettings resolve to exactly the previous behaviour.
 */
export function resolveCalculatorSettings(raw: any): ResolvedCalculatorSettings {
  const defaults = DEFAULT_CALCULATOR_SETTINGS;
  const rawVolumes = Array.isArray(raw?.volumeOptions) ? raw.volumeOptions : [];
  const seenCounts = new Set<number>();
  const seenVolumeIds = new Set<string>();
  const volumeOptions: ResolvedCalculatorSettings["volumeOptions"] = [];
  rawVolumes.forEach((entry: any, idx: number) => {
    const count = toFiniteNumber(entry?.count);
    const discountPercent = toFiniteNumber(entry?.discountPercent);
    if (!Number.isInteger(count) || count <= 0) return;
    if (!Number.isFinite(discountPercent) || discountPercent < 0 || discountPercent >= 100) return;
    if (seenCounts.has(count)) return;
    seenCounts.add(count);
    let id = cleanId(entry?.id, `vol-${count}`);
    if (seenVolumeIds.has(id)) id = `${id}-${idx + 1}`;
    seenVolumeIds.add(id);
    const labelSuffix =
      typeof entry?.labelSuffix === "string" ? entry.labelSuffix.trim() : "";
    volumeOptions.push({
      id,
      count,
      discountPercent,
      discount: discountPercent / 100,
      labelSuffix,
      label: formatVolumeLabel(count, labelSuffix),
    });
  });
  const volumes = volumeOptions.length
    ? volumeOptions
    : defaults.volumeOptions.map((v) => ({
        ...v,
        discount: v.discountPercent / 100,
        label: formatVolumeLabel(v.count, v.labelSuffix),
      }));

  const rawDeliveries = Array.isArray(raw?.deliveryOptions) ? raw.deliveryOptions : [];
  const seenDeliveryIds = new Set<string>();
  const deliveryOptions: DeliveryOption[] = [];
  rawDeliveries.forEach((entry: any, idx: number) => {
    const name = typeof entry?.name === "string" ? entry.name.trim() : "";
    const feePercent = toFiniteNumber(entry?.feePercent);
    if (!name || !Number.isFinite(feePercent) || feePercent < 0 || feePercent > 200) return;
    let id = cleanId(entry?.id, `delivery-${idx + 1}`);
    if (seenDeliveryIds.has(id)) id = `${id}-${idx + 1}`;
    seenDeliveryIds.add(id);
    deliveryOptions.push({
      id,
      name,
      note: typeof entry?.note === "string" ? entry.note.trim() : "",
      feePercent,
    });
  });
  const deliveries = deliveryOptions.length
    ? deliveryOptions
    : defaults.deliveryOptions.map((d) => ({ ...d }));

  const savingsRaw = toFiniteNumber(raw?.savingsPercent);
  return {
    volumeOptions: volumes,
    deliveryOptions: deliveries,
    defaultVolumeId: volumes.some((v) => v.id === raw?.defaultVolumeId)
      ? raw.defaultVolumeId
      : volumes.some((v) => v.id === defaults.defaultVolumeId)
        ? defaults.defaultVolumeId
        : volumes[0].id,
    defaultDeliveryId: deliveries.some((d) => d.id === raw?.defaultDeliveryId)
      ? raw.defaultDeliveryId
      : deliveries.some((d) => d.id === defaults.defaultDeliveryId)
        ? defaults.defaultDeliveryId
        : deliveries[0].id,
    savingsPercent:
      Number.isFinite(savingsRaw) && savingsRaw >= 0
        ? savingsRaw
        : defaults.savingsPercent,
  };
}

/** Editable copy for the admin editor (defaults when legacy/absent). */
export function calculatorSettingsForEditor(raw: any): CalculatorSettings {
  const resolved = resolveCalculatorSettings(raw);
  return {
    volumeOptions: resolved.volumeOptions.map((v) => ({
      id: v.id,
      count: v.count,
      discountPercent: v.discountPercent,
      labelSuffix: v.labelSuffix || "",
    })),
    deliveryOptions: resolved.deliveryOptions.map((d) => ({ ...d })),
    defaultVolumeId: resolved.defaultVolumeId,
    defaultDeliveryId: resolved.defaultDeliveryId,
    savingsPercent: resolved.savingsPercent,
  };
}

export const VOLUME_PRESETS: VolumePreset[] =
  resolveCalculatorSettings(null).volumeOptions;

export const RUSH_FEE_RATE = 0.2;

export function formatMoney(value: number): string {
  return `$${roundMoney(value).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export interface PricingBreakdown {
  baseRate: number;
  /** Rate after the per-service offer (equals baseRate with no offer). */
  rateAfterOffer: number;
  offerDiscountPerImage: number;
  offerValid: boolean;
  volumeCount: number;
  volumeDiscountRate: number;
  rush: boolean;
  deliveryFeeRate: number;
  savingsPercent: number;
  baseTotal: number;
  offerDiscountTotal: number;
  subtotalAfterOffer: number;
  volumeDiscountTotal: number;
  subtotalAfterVolume: number;
  rushFee: number;
  /** Final monthly total, whole dollars (existing public formula). */
  finalTotal: number;
  /** Effective per-image rate after offer + volume + rush. */
  unitRate: number;
  inHouseBenchmark: number;
  estimatedSavings: number;
}

export function calculatePricingBreakdown(
  offer: ResolvedOffer,
  volume: VolumePreset,
  delivery: boolean | DeliveryOption | { feePercent: number },
  savingsPercent: number = DEFAULT_CALCULATOR_SETTINGS.savingsPercent
): PricingBreakdown | null {
  if (!offer || offer.baseRate === null || offer.effectiveRate === null) {
    return null;
  }
  const baseRate = offer.baseRate;
  const rateAfterOffer = offer.effectiveRate;
  const count = volume.count;

  const deliveryFeeRate =
    typeof delivery === "boolean"
      ? delivery
        ? RUSH_FEE_RATE
        : 0
      : Math.max(0, toFiniteNumber(delivery?.feePercent) || 0) / 100;
  const rush = deliveryFeeRate > 0;
  const volumeDiscountRate =
    typeof volume.discount === "number" && Number.isFinite(volume.discount)
      ? volume.discount
      : (toFiniteNumber(volume.discountPercent) || 0) / 100;
  const safeSavingsPercent =
    Number.isFinite(savingsPercent) && savingsPercent >= 0
      ? savingsPercent
      : DEFAULT_CALCULATOR_SETTINGS.savingsPercent;
  const unitRate =
    rateAfterOffer * (1 - volumeDiscountRate) * (1 + deliveryFeeRate);
  const finalTotal = Math.round(unitRate * count);

  const baseTotal = roundMoney(baseRate * count);
  const subtotalAfterOffer = roundMoney(rateAfterOffer * count);
  const offerDiscountTotal = roundMoney(baseTotal - subtotalAfterOffer);
  const subtotalAfterVolume = roundMoney(
    subtotalAfterOffer * (1 - volumeDiscountRate)
  );

  let volumeDiscountTotal: number;
  let rushFee = 0;
  if (rush) {
    volumeDiscountTotal = roundMoney(subtotalAfterOffer - subtotalAfterVolume);
    // Absorbs the whole-dollar final rounding (a few cents at most) so
    // the rows always sum exactly to the final total.
    rushFee = roundMoney(finalTotal - subtotalAfterVolume);
  } else {
    volumeDiscountTotal = roundMoney(subtotalAfterOffer - finalTotal);
  }

  const inHouseBenchmark = Math.round(finalTotal * (1 + safeSavingsPercent / 100));
  return {
    baseRate,
    rateAfterOffer,
    offerDiscountPerImage: roundMoney(baseRate - rateAfterOffer),
    offerValid: offer.valid,
    volumeCount: count,
    volumeDiscountRate,
    rush,
    deliveryFeeRate,
    savingsPercent: safeSavingsPercent,
    baseTotal,
    offerDiscountTotal,
    subtotalAfterOffer,
    volumeDiscountTotal,
    subtotalAfterVolume: rush ? subtotalAfterVolume : finalTotal,
    rushFee,
    finalTotal,
    unitRate,
    inHouseBenchmark,
    estimatedSavings: Math.max(0, inHouseBenchmark - finalTotal),
  };
}
