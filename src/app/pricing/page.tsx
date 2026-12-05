import type { Metadata } from "next";
import PricingClient from "@/components/pages/PricingClient";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildPageMetadata, resolveCanonicalUrl, SITE_URL } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Pricing — All-Inclusive ₹299 Digital Invitation Suite | You Are Mine",
  description:
    "Flat ₹299 per digital invitation webpage with zero monthly or yearly fees. Includes custom photos, music player, guest RSVP, live countdown, and instant WhatsApp sharing.",
  path: "/pricing",
  keywords: [
    "digital invitation price",
    "₹299 wedding website",
    "online wedding card cost India",
    "You Are Mine pricing",
  ],
});

export default function PricingPage() {
  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: "You Are Mine Digital Invitation Suite",
    description:
      "Flat-rate bespoke interactive digital invitation website for weddings, engagements, anniversaries, and birthdays.",
    image: [`${SITE_URL}/herobg.webp`],
    brand: { "@type": "Brand", name: "You Are Mine" },
    offers: {
      "@type": "Offer",
      url: resolveCanonicalUrl("/pricing"),
      priceCurrency: "INR",
      price: "299.00",
      availability: "https://schema.org/InStock",
    },
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "Are there any monthly or yearly subscription fees?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "No! We never charge recurring subscriptions, monthly renewals, or annual fees. You pay a single flat price of ₹299 per card, and that is it.",
        },
      },
      {
        "@type": "Question",
        name: "Does the ₹299 price apply to every template?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Yes! Every design in our collection — Royal Palace Weddings, South Indian Temple Muhurtham, Interactive Proposals, and Birthdays — is ₹299. No hidden tiers or upsells.",
        },
      },
      {
        "@type": "Question",
        name: "Can I edit my invitation after publishing?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Yes! Your invitation is saved permanently in your account. You can edit names, timings, dates, venue details, or photos anytime at no extra cost.",
        },
      },
      {
        "@type": "Question",
        name: "Do guests need to install an app to view the invitation?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "No app is needed. When you share your custom link via WhatsApp or SMS, guests simply tap to open the full interactive invitation in their browser.",
        },
      },
      {
        "@type": "Question",
        name: "Do you ship printed physical invitations?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "You Are Mine is strictly a bespoke digital invitation platform. We deliver interactive web pages that can be viewed and shared anywhere in the world instantly.",
        },
      },
    ],
  };

  return (
    <>
      <JsonLd data={[productSchema, faqSchema]} />
      <PricingClient />
    </>
  );
}
