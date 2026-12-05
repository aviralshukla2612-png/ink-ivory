import type { Metadata } from "next";

const candidateSiteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  ""
)
  .trim()
  .replace(/\/+$/, "");

const isLocalhostOrLan = /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/i.test(
  candidateSiteUrl
);

export const SITE_URL =
  candidateSiteUrl && !isLocalhostOrLan ? candidateSiteUrl : "https://youaremine.online";
export const SITE_NAME = "You Are Mine";
export const DEFAULT_OG_IMAGE = `${SITE_URL}/herobg.webp`;

export interface PageMetadataOptions {
  title: string;
  description: string;
  path?: string;
  keywords?: string[];
  image?: string;
  type?: "website" | "article";
  noIndex?: boolean;
}

export function resolveCanonicalUrl(path: string = "/"): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  return `${SITE_URL}${clean === "/" ? "" : clean}`;
}

export function resolveOgImageUrl(image?: string): string {
  if (!image) return DEFAULT_OG_IMAGE;
  if (/^https?:\/\//i.test(image)) return image;
  return `${SITE_URL}${image.startsWith("/") ? image : `/${image}`}`;
}

export function buildPageMetadata(opts: PageMetadataOptions): Metadata {
  const canonicalUrl = resolveCanonicalUrl(opts.path || "/");
  const imageUrl = resolveOgImageUrl(opts.image);

  return {
    metadataBase: new URL(SITE_URL),
    title: opts.title,
    description: opts.description,
    keywords: opts.keywords,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: opts.type || "website",
      siteName: SITE_NAME,
      locale: "en_IN",
      url: canonicalUrl,
      title: opts.title,
      description: opts.description,
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: opts.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: opts.title,
      description: opts.description,
      images: [imageUrl],
    },
    robots: opts.noIndex
      ? {
          index: false,
          follow: false,
          nocache: true,
        }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-video-preview": -1,
            "max-image-preview": "large",
            "max-snippet": -1,
          },
        },
  };
}
