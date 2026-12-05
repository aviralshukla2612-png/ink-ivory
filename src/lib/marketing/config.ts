import { store } from "@/lib/store";

export interface PublicMarketingConfig {
  pixelId: string;
  pixelEnabled: boolean;
  metaDomainVerification: string;
  googleSiteVerification: string;
  ga4MeasurementId: string;
  catalogEnabled: boolean;
}

export interface ServerMarketingConfig extends PublicMarketingConfig {
  capiAccessToken: string;
  capiEnabled: boolean;
  capiIncludeMobileOrders: boolean;
  testEventCode: string;
  graphApiBaseUrl: string;
}

const DEFAULT_META_GRAPH_BASE = "https://graph.facebook.com/v21.0";
const DEFAULT_META_PIXEL_ID = "1877325433453617";

function resolveGraphApiBaseUrl(): string {
  const configured = (process.env.META_GRAPH_API_BASE_URL || "").trim().replace(/\/+$/, "");
  if (!configured) return DEFAULT_META_GRAPH_BASE;

  if (configured.startsWith("https://graph.facebook.com")) {
    return configured;
  }

  // Strictly permit local mock HTTP endpoint only for automated verification runs
  const allowLocalTestEndpoint =
    process.env.NODE_ENV !== "production" || process.env.META_GRAPH_API_TEST_MODE === "true";
  if (
    allowLocalTestEndpoint &&
    /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?(\/.*)?$/i.test(configured)
  ) {
    return configured;
  }

  return DEFAULT_META_GRAPH_BASE;
}

export function getPublicMarketingConfig(): PublicMarketingConfig {
  const stored = store.getMarketingConfigSync();
  const envPixelId = (
    process.env.META_PIXEL_ID ||
    process.env.NEXT_PUBLIC_META_PIXEL_ID ||
    ""
  ).trim();

  const pixelId = (stored.metaPixelId || envPixelId || DEFAULT_META_PIXEL_ID).trim();
  const ga4MeasurementId = (
    stored.ga4MeasurementId ||
    process.env.NEXT_PUBLIC_GA4_ID ||
    process.env.GA4_MEASUREMENT_ID ||
    ""
  ).trim();
  const metaDomainVerification = (
    stored.metaDomainVerification ||
    process.env.META_DOMAIN_VERIFICATION ||
    ""
  ).trim();
  const googleSiteVerification = (
    stored.googleSiteVerification ||
    process.env.GOOGLE_SITE_VERIFICATION ||
    ""
  ).trim();

  return {
    pixelId,
    pixelEnabled: stored.metaPixelEnabled ?? true,
    metaDomainVerification,
    googleSiteVerification,
    ga4MeasurementId,
    catalogEnabled: stored.metaCatalogEnabled ?? true,
  };
}

export function getServerMarketingConfig(): ServerMarketingConfig {
  const pub = getPublicMarketingConfig();
  const stored = store.getMarketingConfigSync();
  const storedToken = store.getMarketingCapiSecretSync();
  const envToken = (process.env.META_CAPI_ACCESS_TOKEN || "").trim();
  const testEventCode = (
    stored.metaTestEventCode ||
    process.env.META_TEST_EVENT_CODE ||
    ""
  ).trim();

  return {
    ...pub,
    capiAccessToken: storedToken || envToken,
    capiEnabled: stored.metaCapiEnabled ?? true,
    capiIncludeMobileOrders: stored.metaCapiIncludeMobileOrders ?? true,
    testEventCode,
    graphApiBaseUrl: resolveGraphApiBaseUrl(),
  };
}
