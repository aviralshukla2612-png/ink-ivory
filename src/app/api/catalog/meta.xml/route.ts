import { NextRequest, NextResponse } from "next/server";
import { checkRateLimitAsync } from "@/lib/security/rate-limit";
import { createRateLimitResponse } from "@/lib/security/rate-limit-response";
import { getPublicTemplates } from "@/lib/templates/public-templates";
import { getPublicMarketingConfig } from "@/lib/marketing/config";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

function escapeXml(value: string): string {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function resolveAbsoluteUrl(baseUrl: string, pathOrUrl?: string): string {
  if (!pathOrUrl) return `${baseUrl}/images/templates/royal-navy-wedding-card.webp`;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${baseUrl}${pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`}`;
}

export async function GET(request: NextRequest) {
  const rl = await checkRateLimitAsync(request, "catalogFeed");
  if (!rl.success) return createRateLimitResponse(rl);

  const cfg = getPublicMarketingConfig();
  if (!cfg.catalogEnabled) {
    return new NextResponse("Product catalog feed is disabled.", { status: 404 });
  }

  const baseUrl = SITE_URL;
  const templates = await getPublicTemplates();

  const itemsXml = templates
    .map((tpl) => {
      const productUrl = `${baseUrl}/templates/${encodeURIComponent(tpl.slug)}`;
      const imageUrl = resolveAbsoluteUrl(baseUrl, tpl.previewImage);
      const priceValue = Number(tpl.price ?? 299);
      const originalValue = Number(tpl.originalPrice || tpl.originalPriceINR || 999);
      const hasDiscount = originalValue > priceValue;
      const regularPrice = hasDiscount ? originalValue : priceValue;

      return `    <item>
      <g:id>${escapeXml(tpl.id)}</g:id>
      <g:title>${escapeXml(tpl.title)}</g:title>
      <g:description>${escapeXml(tpl.description || `${tpl.title} — Bespoke digital invitation webpage by You Are Mine.`)}</g:description>
      <g:link>${escapeXml(productUrl)}</g:link>
      <g:image_link>${escapeXml(imageUrl)}</g:image_link>
      <g:brand>You Are Mine</g:brand>
      <g:condition>new</g:condition>
      <g:availability>in stock</g:availability>
      <g:price>${regularPrice.toFixed(2)} INR</g:price>
${hasDiscount ? `      <g:sale_price>${priceValue.toFixed(2)} INR</g:sale_price>\n` : ""}      <g:google_product_category>Arts &amp; Entertainment &gt; Party &amp; Celebration &gt; Invitations</g:google_product_category>
      <g:product_type>${escapeXml(`Digital Invitations > ${tpl.occasion || "Special Moments"}`)}</g:product_type>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title>You Are Mine — Bespoke Digital Invitation Catalog</title>
    <link>${escapeXml(baseUrl)}</link>
    <description>Luxury interactive digital invitation web pages for weddings, engagements, anniversaries, birthdays, and special moments.</description>
${itemsXml}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
