import type { Metadata } from "next";
import MusicLibraryClient from "@/components/pages/MusicLibraryClient";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Curated Soundtrack & Shehnai Music Library | You Are Mine",
  description:
    "Browse classical wedding shehnai, Bollywood melodies, romantic acoustic tracks, or upload your own MP3 for your bespoke digital invitation.",
  path: "/music",
  keywords: [
    "wedding invitation song library",
    "digital invite background music",
    "shehnai track for online wedding card",
  ],
});

export default function MusicPage() {
  return <MusicLibraryClient />;
}
