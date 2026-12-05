import type { Metadata } from "next";
import ContactClient from "@/components/pages/ContactClient";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Concierge & Customer Support | You Are Mine",
  description:
    "Contact You Are Mine concierge support for help customizing or publishing your interactive wedding or event invitation web page.",
  path: "/contact",
});

export default function ContactPage() {
  return <ContactClient />;
}
