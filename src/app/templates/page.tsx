import type { Metadata } from "next";
import TemplatesCatalogClient from "@/components/pages/TemplatesCatalogClient";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Digital Invitation Templates — Weddings, Birthdays & Celebrations | You Are Mine",
  description:
    "Browse interactive luxury wedding, engagement, anniversary, birthday & date planner invitation web page templates. Customize live with custom photos and music at ₹299.",
  path: "/templates",
  keywords: [
    "digital wedding invitation templates",
    "Indian wedding card websites",
    "birthday web invite",
    "South Indian wedding digital card",
    "interactive love invitation",
  ],
});

export default function TemplatesPage() {
  return <TemplatesCatalogClient />;
}
