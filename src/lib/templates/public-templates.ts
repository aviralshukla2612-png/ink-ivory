import { store } from "@/lib/store";
import { templatesData } from "@/data/templates";
import { APPROVED_RENDERER_REGISTRY } from "@/lib/templates/renderer-registry";
import { computeDiscountBadge } from "@/lib/pricing-badge";
import { Template } from "@/types";

/**
 * Returns all public templates with real-time admin prices and metadata overrides from the store.
 */
export async function getPublicTemplates(): Promise<Template[]> {
  try {
    const storeTemplates = await store.getAllTemplates();
    if (!storeTemplates || storeTemplates.length === 0) {
      return templatesData;
    }

    const result: Template[] = [];

    // 1. Map base templates with live admin store overrides
    for (const base of templatesData) {
      const storeTpl = storeTemplates.find(
        (st) =>
          st.id === base.id ||
          st.slug === base.slug ||
          (st.liveDemoUrl && base.liveDemoUrl && st.liveDemoUrl === base.liveDemoUrl)
      );

      if (storeTpl) {
        // If admin deactivated or archived the template, hide from public catalog
        if (storeTpl.isActive === false || storeTpl.status === "ARCHIVED") {
          continue;
        }

        const priceRec = await store.getTemplatePrice(storeTpl.id);
        const priceINR =
          typeof storeTpl.priceINR === "number"
            ? storeTpl.priceINR
            : priceRec && typeof priceRec.amount === "number"
            ? Math.round(priceRec.amount / 100)
            : base.price ?? 299;

        const resolvedLiveDemoUrl =
          storeTpl.liveDemoUrl ||
          APPROVED_RENDERER_REGISTRY[(storeTpl as any).rendererId || ""]?.targetRoute ||
          base.liveDemoUrl;

        result.push({
          ...base,
          title: storeTpl.title || base.title,
          slug: storeTpl.slug || base.slug,
          occasion: (storeTpl.occasion as any) || base.occasion,
          description: storeTpl.description || base.description,
          tier: storeTpl.tier || base.tier,
          badge: storeTpl.badge || base.badge,
          previewImage:
            storeTpl.previewImage &&
            storeTpl.previewImage !== "/images/templates/udaipur-royal-palace-card.jpg" &&
            storeTpl.previewImage !== "/images/templates/editorial-video-card.webp" &&
            storeTpl.previewImage !== "/images/templates/editorial-video-card-v2.webp"
              ? storeTpl.previewImage
              : base.previewImage,
          liveDemoUrl: resolvedLiveDemoUrl,
          rendererId: (storeTpl as any).rendererId || base.rendererId,
          embedUrl: `/embed/${encodeURIComponent(storeTpl.slug || base.slug || base.id)}`,
          customizeUrl: `/customize/${encodeURIComponent(base.id)}`,
          price: priceINR,
          originalPrice: storeTpl.originalPriceINR || base.originalPrice || 999,
          originalPriceINR: storeTpl.originalPriceINR || base.originalPrice || 999,
          discountBadge: computeDiscountBadge(
            priceINR,
            storeTpl.originalPriceINR || base.originalPrice || 999,
            storeTpl.discountBadge
          ) || undefined,
          isFree: priceINR === 0,
        });
      } else {
        const origPrice = base.originalPrice || 999;
        result.push({
          ...base,
          discountBadge: computeDiscountBadge(base.price, origPrice, base.discountBadge) || undefined,
          embedUrl: `/embed/${encodeURIComponent(base.slug || base.id)}`,
          customizeUrl: `/customize/${encodeURIComponent(base.id)}`,
        });
      }
    }

    // 2. Add any newly created templates from store that are not in static templatesData
    for (const st of storeTemplates) {
      const alreadyIncluded = result.some((r) => r.id === st.id || r.slug === st.slug);
      if (!alreadyIncluded && st.isActive !== false && st.status === "ACTIVE") {
        const priceRec = await store.getTemplatePrice(st.id);
        const priceINR =
          priceRec && priceRec.amount !== undefined
            ? Math.round(priceRec.amount / 100)
            : st.priceINR !== undefined
            ? st.priceINR
            : 349;
        const rendererDef = APPROVED_RENDERER_REGISTRY[(st as any).rendererId || ""];
        const liveDemoUrl = st.liveDemoUrl || rendererDef?.targetRoute || "/template-01";
        const origINR = st.originalPriceINR || 999;

        result.push({
          id: st.id,
          slug: st.slug,
          title: st.title,
          occasion: (st.occasion as any) || "Wedding",
          description: st.description || "",
          price: priceINR,
          originalPrice: origINR,
          originalPriceINR: origINR,
          discountBadge: computeDiscountBadge(priceINR, origINR, st.discountBadge) || undefined,
          isFree: priceINR === 0,
          isFeatured: false,
          rating: 5.0,
          reviewsCount: 1,
          previewImage: st.previewImage || rendererDef?.previewThumbnail || "/images/templates/royal-navy-wedding-card.jpg",
          liveDemoUrl,
          rendererId: (st as any).rendererId,
          embedUrl: `/embed/${encodeURIComponent(st.slug || st.id)}`,
          customizeUrl: `/customize/${encodeURIComponent(st.id)}`,
          tags: [st.occasion || "Wedding", st.tier || "SIGNATURE"],
          badge: st.badge || "NEW",
          tier: st.tier || "SIGNATURE",
          photoOption: "Couple photo or two separate",
          useItFor: `Use it for: ${st.occasion || "Wedding"}`,
          defaultFields: (st.defaultFields as any) || {},
          designConfig: (st.designConfig as any) || {
            themeColor: "#0E1524",
            textColor: "#FAF7F0",
            accentColor: "#D4AF37",
            fontFamily: "serif",
            orientation: "portrait",
            borderStyle: "ornate",
          },
        });
      }
    }

    return result;
  } catch (err) {
    console.error("Error in getPublicTemplates:", err);
    return templatesData;
  }
}

/**
 * Returns a single template with live admin price and metadata by ID, slug, or demo alias.
 */
export async function getPublicTemplateById(idOrSlug: string): Promise<Template | null> {
  const templates = await getPublicTemplates();
  return (
    templates.find(
      (t) =>
        t.id === idOrSlug ||
        t.slug === idOrSlug ||
        t.liveDemoUrl?.includes(idOrSlug) ||
        (idOrSlug === "template-01" && (t.id === "tpl-wedding-navy-01" || t.slug === "the-royal-navy-wedding")) ||
        (idOrSlug === "template-02" && (t.id === "tpl-anniversary-gold-02" || t.slug === "golden-botanical-anniversary")) ||
        (idOrSlug === "template-03" && (t.id === "tpl-engagement-garden-03" || t.slug === "thirumanam-south-indian-temple-wedding")) ||
        (idOrSlug === "template-04" && (t.id === "tpl-wedding-paper-palace-04" || t.slug === "paper-palace-wedding")) ||
        (idOrSlug === "template-05" && (t.id === "tpl-wedding-south-indian-05" || t.slug === "traditional-south-indian-wedding")) ||
        (idOrSlug === "template-06" && (t.id === "tpl-wedding-terrace-06" || t.slug === "royal-terrace-palace-wedding")) ||
        (idOrSlug === "template-07" && (t.id === "tpl-wedding-mughal-07" || t.slug === "royal-mughal-archway-wedding")) ||
        (idOrSlug === "template-08" && (t.id === "tpl-wedding-jaipur-08" || t.slug === "royal-jaipur-palace-story")) ||
        (idOrSlug === "template-09" && (t.id === "tpl-wedding-editorial-09" || t.slug === "black-gold-editorial-video")) ||
        (idOrSlug === "template-10" && (t.id === "tpl-wedding-storybook-10" || t.slug === "lotus-temple-animated-wedding")) ||
        (idOrSlug === "template-11" && (t.id === "tpl-wedding-sheesh-mahal-11" || t.slug === "sheesh-mahal-mirror-palace-wedding")) ||
        (idOrSlug === "birthday" && (t.id === "tpl-birthday-botanical-04" || t.slug === "interactive-birthday-celebration")) ||
        (idOrSlug === "valentine" && (t.id === "tpl-valentine-interactive-05" || t.slug === "will-you-be-my-valentine")) ||
        (idOrSlug === "date-planner" && (t.id === "tpl-date-planner-07" || t.slug === "our-date-planner"))
    ) || null
  );
}
