import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/api/catalog/meta.xml"],
        disallow: [
          "/admin",
          "/api/",
          "/cart",
          "/checkout",
          "/customize",
          "/order-success",
          "/embed",
          "/account",
          "/wishlist",
          "/invite",
          "/footer-test",
          "/preview",
          "/template-01",
          "/template-02",
          "/template-03",
          "/template-04",
          "/template-05",
          "/template-06",
          "/template-07",
          "/template-08",
          "/template-09",
          "/template-10",
          "/valentine",
          "/birthday",
          "/date-planner",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
