import { store } from "@/lib/store";
import { templatesData } from "@/data/templates";
import { getPublicTemplateById } from "@/lib/templates/public-templates";

export interface PricingQuote {
  templateId: string;
  templateTitle: string;
  currency: string;
  currencySymbol: string;
  baseAmountPaise: number;
  discountPaise: number;
  finalAmountPaise: number;
  baseAmountRupees: number;
  discountRupees: number;
  finalAmountRupees: number;
  couponCode?: string;
  couponApplied: boolean;
  couponError?: string;
  features: string[];
}

// Server-managed discount codes
const PROMO_CODES: Record<string, { type: "percent" | "flat"; value: number; desc: string }> = {
  LOVE2026: { type: "percent", value: 20, desc: "20% Valentine Special Discount" },
  YOUMINE50: { type: "flat", value: 5000, desc: "₹50 Flat Launch Discount" },
  MINE50: { type: "flat", value: 5000, desc: "₹50 Flat Launch Discount" },
  INKIVORY50: { type: "flat", value: 5000, desc: "₹50 Flat Launch Discount" },
  FIRSTINVITE: { type: "percent", value: 15, desc: "15% First Invitation Discount" },
};

export async function calculateQuote(templateId: string, couponCode?: string): Promise<PricingQuote> {
  const publicTpl = await getPublicTemplateById(templateId);
  const storeTpl = await store.getTemplate(publicTpl?.id || templateId);
  const resolvedId = storeTpl?.id || publicTpl?.id || templateId;
  const priceRecord = await store.getTemplatePrice(resolvedId);
  const directTpl = templatesData.find(
    (t) => t.id === resolvedId || t.slug === resolvedId || t.id === templateId || t.slug === templateId
  );
  const template = storeTpl || publicTpl || directTpl;

  // Authoritative template price from live store (falls back to static catalog only if unset)
  const resolvedRupees =
    typeof storeTpl?.priceINR === "number"
      ? storeTpl.priceINR
      : priceRecord && typeof priceRecord.amount === "number"
      ? Math.round(priceRecord.amount / 100)
      : typeof publicTpl?.price === "number"
      ? publicTpl.price
      : directTpl?.price ?? 299;

  const settings = await store.getPlatformSettings();
  const activeCurrency = settings.defaultCurrency === "USD" ? "USD" : "INR";
  const currencySymbol = activeCurrency === "USD" ? "$" : "₹";
  const INR_TO_USD_RATE = 85;

  const baseInrPaise =
    priceRecord && typeof priceRecord.amount === "number"
      ? priceRecord.amount
      : Math.max(0, Math.round(resolvedRupees * 100));

  const baseAmountPaise =
    activeCurrency === "USD"
      ? Math.max(100, Math.round(baseInrPaise / INR_TO_USD_RATE))
      : baseInrPaise;

  let discountPaise = 0;
  let couponApplied = false;
  let couponError: string | undefined;

  const cleanCoupon = couponCode ? couponCode.trim().toUpperCase() : undefined;

  if (cleanCoupon) {
    // 1. Authoritative Admin-Managed Coupons (store.coupons) take priority over legacy codes
    const allAdminCoupons = await store.listCoupons();
    const adminCoupon = allAdminCoupons.find((c) => c.code.toUpperCase() === cleanCoupon);

    if (adminCoupon) {
      const notExpired = !adminCoupon.expiresAt || Date.now() <= new Date(adminCoupon.expiresAt).getTime();
      const underLimit = !adminCoupon.usageLimit || (adminCoupon.usageCount || 0) < adminCoupon.usageLimit;
      const meetsMinOrder = !adminCoupon.minOrderValuePaise || baseInrPaise >= adminCoupon.minOrderValuePaise;

      if (!adminCoupon.isActive) {
        couponError = `Promo code "${cleanCoupon}" is currently inactive.`;
      } else if (!notExpired) {
        couponError = `Promo code "${cleanCoupon}" has expired.`;
      } else if (!underLimit) {
        couponError = `Promo code "${cleanCoupon}" has reached its maximum usage limit.`;
      } else if (!meetsMinOrder) {
        const minRupees = Math.ceil((adminCoupon.minOrderValuePaise || 0) / 100);
        couponError = `Minimum order of ₹${minRupees} is required to use "${cleanCoupon}".`;
      } else {
        if (adminCoupon.discountType === "PERCENTAGE") {
          const pct = Math.max(0, Math.min(99, adminCoupon.discountValue));
          let rawDiscount = Math.round((baseAmountPaise * pct) / 100);
          if (adminCoupon.maxDiscountPaise && adminCoupon.maxDiscountPaise > 0) {
            const maxMinor =
              activeCurrency === "USD"
                ? Math.round(adminCoupon.maxDiscountPaise / INR_TO_USD_RATE)
                : adminCoupon.maxDiscountPaise;
            rawDiscount = Math.min(rawDiscount, maxMinor);
          }
          discountPaise = Math.min(baseAmountPaise, rawDiscount);
        } else {
          const flatMinor =
            activeCurrency === "USD"
              ? Math.round(adminCoupon.discountValue / INR_TO_USD_RATE)
              : adminCoupon.discountValue;
          discountPaise = Math.min(baseAmountPaise, Math.max(0, flatMinor));
        }

        // Preserve minimum gateway payable amount (100 paise = ₹1 / $1) when base price >= 100
        if (baseAmountPaise >= 100 && baseAmountPaise - discountPaise < 100) {
          discountPaise = Math.max(0, baseAmountPaise - 100);
        }
        couponApplied = discountPaise > 0;
        if (!couponApplied) {
          couponError = `Promo code "${cleanCoupon}" could not be applied to this item.`;
        }
      }
      // Note: If an admin explicitly created & disabled/expired this code in Admin Coupons,
      // do NOT fall back to legacy PROMO_CODES.
    } else if (PROMO_CODES[cleanCoupon]) {
      const promo = PROMO_CODES[cleanCoupon];
      if (promo.type === "percent") {
        discountPaise = Math.round((baseAmountPaise * promo.value) / 100);
      } else {
        const flatMinor =
          activeCurrency === "USD" ? Math.round(promo.value / INR_TO_USD_RATE) : promo.value;
        discountPaise = Math.min(baseAmountPaise, flatMinor);
      }
      if (baseAmountPaise >= 100 && baseAmountPaise - discountPaise < 100) {
        discountPaise = Math.max(0, baseAmountPaise - 100);
      }
      couponApplied = discountPaise > 0;
    } else {
      couponError = `Promo code "${cleanCoupon}" is not valid.`;
    }
  }

  const finalAmountPaise = Math.max(0, baseAmountPaise - discountPaise);

  return {
    templateId: template?.id || templateId,
    templateTitle: template?.title || "Bespoke Invitation Web Page",
    currency: activeCurrency,
    currencySymbol,
    baseAmountPaise,
    discountPaise,
    finalAmountPaise,
    baseAmountRupees: activeCurrency === "USD" ? Number((baseAmountPaise / 100).toFixed(2)) : Math.round(baseAmountPaise / 100),
    discountRupees: activeCurrency === "USD" ? Number((discountPaise / 100).toFixed(2)) : Math.round(discountPaise / 100),
    finalAmountRupees: activeCurrency === "USD" ? Number((finalAmountPaise / 100).toFixed(2)) : Math.round(finalAmountPaise / 100),
    couponCode: couponApplied ? cleanCoupon : undefined,
    couponApplied,
    ...(couponError ? { couponError } : {}),
    features: [
      "Your Custom Shareable Link (e.g. youaremine.com/invite/riya-aarav)",
      "Instant 1-Click WhatsApp sharing for family & friends",
      "Live & Active for 1 Full Year for your celebrations",
      "Background music & opening animations included",
      "Opens smoothly on every phone & laptop (no guest app needed)",
      "Guest RSVP collection & event schedule details",
      "100% Ad-Free, clean luxury experience for your guests",
    ],
  };
}
