/**
 * Computes a dynamic discount percentage badge (e.g. "70% OFF", "65% OFF", "99% OFF")
 * from the active selling price and original MRP price.
 *
 * - Returns null when there is no real discount (originalPrice <= price or <= 0).
 * - Clamps paid discounts to 1%..99% so a ₹1 promo never displays a misleading "100% OFF".
 * - Preserves intentional non-percentage custom promo tags (e.g. "LAUNCH DEAL"),
 *   while always recalculating empty or "% OFF" strings from live prices.
 */
const PERCENT_OFF_REGEX = /^\d{1,3}%\s*OFF$/i;

export function isAutoPercentBadge(badge?: string | null): boolean {
  const trimmed = (badge || "").trim();
  return !trimmed || PERCENT_OFF_REGEX.test(trimmed);
}

export function computeDiscountPercent(
  price: number | null | undefined,
  originalPrice: number | null | undefined
): number {
  const sell = Number(price);
  const mrp = Number(originalPrice);
  if (!Number.isFinite(sell) || !Number.isFinite(mrp) || mrp <= 0 || sell < 0 || sell >= mrp) {
    return 0;
  }
  if (sell === 0) return 100;
  const raw = Math.round(((mrp - sell) / mrp) * 100);
  return Math.min(99, Math.max(1, raw));
}

export function computeDiscountBadge(
  price: number | null | undefined,
  originalPrice: number | null | undefined,
  customBadge?: string | null
): string | null {
  const trimmed = (customBadge || "").trim();
  if (trimmed && !PERCENT_OFF_REGEX.test(trimmed)) {
    return trimmed;
  }
  const pct = computeDiscountPercent(price, originalPrice);
  if (pct <= 0) return null;
  if (pct === 100) return "FREE";
  return `${pct}% OFF`;
}
