import { z } from "zod";

/**
 * You Are Mine — Centralized Zod Validation Schemas
 * Enforces OWASP A03 / A04 Input Validation & Sanitization across all endpoints.
 */

// Safe alphanumeric slug pattern
export const SlugSchema = z
  .string()
  .min(3, "Slug must be at least 3 characters")
  .max(60, "Slug cannot exceed 60 characters")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug can only contain lowercase alphanumeric characters and single hyphens");

const MAX_DRAFT_JSON_BYTES = 250 * 1024; // 250 KB cap per fields/design payload
const BoundedRecordSchema = z
  .record(z.string(), z.any())
  .refine(
    (obj) => {
      try {
        return Buffer.byteLength(JSON.stringify(obj), "utf8") <= MAX_DRAFT_JSON_BYTES;
      } catch {
        return false;
      }
    },
    { message: "Draft payload exceeds maximum allowed size (250 KB)." }
  );

// Only non-privileged draft statuses may be requested by client code;
// PAYMENT_PENDING and PUBLISHED are exclusively server-controlled transitions.
const ClientWritableDraftStatusSchema = z.enum(["DRAFT", "READY_TO_PUBLISH", "ARCHIVED"]);

// Draft Creation Schema
export const CreateDraftSchema = z.object({
  id: z.string().max(100).optional(),
  templateId: z.string().min(1, "templateId is required").max(100),
  title: z.string().max(200).optional().default("My Invitation Draft"),
  userId: z.string().max(100).optional(),
  fields: BoundedRecordSchema.optional().default({}),
  design: BoundedRecordSchema.optional().default({}),
  customAudioUrl: z.string().max(500).optional().nullable(),
  customAudioTitle: z.string().max(200).optional().nullable(),
  status: ClientWritableDraftStatusSchema.optional().default("DRAFT"),
});

// Draft Update Schema
export const UpdateDraftSchema = z.object({
  title: z.string().max(200).optional(),
  fields: BoundedRecordSchema.optional(),
  design: BoundedRecordSchema.optional(),
  customAudioUrl: z.string().max(500).optional().nullable(),
  customAudioTitle: z.string().max(200).optional().nullable(),
  status: ClientWritableDraftStatusSchema.optional(),
});

export const MarketingAttributionSchema = z.object({
  fbp: z.string().max(150).optional(),
  fbc: z.string().max(250).optional(),
  fbclid: z.string().max(200).optional(),
  eventSourceUrl: z.string().max(500).optional(),
  checkoutEventId: z.string().max(120).optional(),
  utmSource: z.string().max(100).optional(),
  utmMedium: z.string().max(100).optional(),
  utmCampaign: z.string().max(150).optional(),
  utmContent: z.string().max(150).optional(),
  utmTerm: z.string().max(150).optional(),
});

export const PaymentProviderIdSchema = z.enum(["razorpay", "apple_iap", "google_play"]);

// Create Payment Order Schema
export const CreatePaymentOrderSchema = z.object({
  draftId: z.string().min(1, "draftId is required").max(100),
  provider: PaymentProviderIdSchema.optional().default("razorpay"),
  couponCode: z.string().max(50).optional(),
  customerPhone: z.string().max(30).optional(),
  customerName: z.string().max(100).optional(),
  otpVerificationToken: z.string().max(300).optional(),
  amount: z.number().optional(),
  marketingAttribution: MarketingAttributionSchema.optional(),
});

// Verify Payment Schema
export const VerifyPaymentSchema = z.object({
  orderId: z.string().min(5, "orderId is required").max(100),
  paymentId: z.string().min(5, "paymentId is required").max(100),
  provider: PaymentProviderIdSchema.optional().default("razorpay"),
  signature: z.string().max(200).optional().default(""),
  draftId: z.string().min(1, "draftId is required").max(100),
  requestedSlug: SlugSchema.optional(),
  customerPhone: z.string().max(30).optional(),
  customerName: z.string().max(100).optional(),
  marketingAttribution: MarketingAttributionSchema.optional(),
});

// Admin Price Update Schema
export const AdminUpdatePriceSchema = z.object({
  action: z.literal("update-price"),
  templateId: z.string().min(1).max(100),
  amountPaise: z.number().int().positive("Price must be a positive integer in paise"),
  promotionalPricePaise: z.number().int().positive().optional(),
});

// Price Quote Schema
export const PriceQuoteSchema = z.object({
  templateId: z.string().min(1).max(100),
  couponCode: z.string().max(50).optional(),
});

// -------------------------------------------------------------
// Milestone 3: Template & Category Schemas
// -------------------------------------------------------------

export const CreateTemplateSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters").max(150),
  slug: SlugSchema,
  occasion: z.string().min(2, "Occasion/Category is required").max(50),
  description: z.string().min(10, "Description must be at least 10 characters").max(1000),
  previewImage: z.string().max(500).optional(),
  liveDemoUrl: z.string().max(500).optional(),
  badge: z.string().max(50).optional(),
  tier: z.enum(["PREMIUM", "SIGNATURE", "DELUXE", "ROYAL"]).default("SIGNATURE"),
  priceINR: z.number().min(0, "Price cannot be negative").max(100000).default(299),
  originalPriceINR: z.number().min(0).max(100000).optional(),
  discountBadge: z.string().max(50).optional(),
  promotionalPriceINR: z.number().min(0).max(100000).optional(),
  rendererId: z.string().min(2, "Renderer ID is required").max(100),
  tags: z.array(z.string().max(50)).optional(),
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).default("DRAFT"),
  defaultFields: z.record(z.string(), z.any()).optional(),
  designConfig: z.record(z.string(), z.any()).optional(),
});

export const UpdateTemplateSchema = z.object({
  title: z.string().min(3).max(150).optional(),
  occasion: z.string().min(2).max(50).optional(),
  description: z.string().min(10).max(1000).optional(),
  previewImage: z.string().max(500).optional(),
  liveDemoUrl: z.string().max(500).optional(),
  badge: z.string().max(50).optional(),
  tier: z.enum(["PREMIUM", "SIGNATURE", "DELUXE", "ROYAL"]).optional(),
  priceINR: z.number().min(0).max(100000).optional(),
  originalPriceINR: z.number().min(0).max(100000).optional(),
  discountBadge: z.string().max(50).optional(),
  promotionalPriceINR: z.number().min(0).max(100000).optional(),
  rendererId: z.string().min(2).max(100).optional(),
  tags: z.array(z.string().max(50)).optional(),
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).optional(),
  isActive: z.boolean().optional(),
  defaultFields: z.record(z.string(), z.any()).optional(),
  designConfig: z.record(z.string(), z.any()).optional(),
});

export const DuplicateTemplateSchema = z.object({
  newTitle: z.string().min(3).max(150).optional(),
  newSlug: SlugSchema.optional(),
});

export const CreateCategorySchema = z.object({
  name: z.string().min(2, "Category name must be at least 2 characters").max(50),
  slug: SlugSchema,
  icon: z.string().max(50).optional().default("Tag"),
  description: z.string().max(250).optional(),
});

export const UpdateCategorySchema = z.object({
  name: z.string().min(2).max(50).optional(),
  icon: z.string().max(50).optional(),
  description: z.string().max(250).optional(),
  displayOrder: z.number().int().min(1).optional(),
  isActive: z.boolean().optional(),
});

export const CreateCouponSchema = z
  .object({
    code: z.string().trim().min(3).max(30).regex(/^[A-Z0-9_-]+$/, "Coupon code must be uppercase alphanumeric"),
    discountType: z.enum(["PERCENTAGE", "FIXED"]),
    discountValue: z.number().positive(),
    minOrderValuePaise: z.number().int().nonnegative().default(29900),
    maxDiscountPaise: z.number().int().positive().nullable().optional(),
    usageLimit: z.number().int().positive().default(500),
    expiresAt: z.string().datetime().nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .refine(
    (d) => d.discountType !== "PERCENTAGE" || (d.discountValue >= 1 && d.discountValue <= 99),
    { message: "Percentage discount must be between 1% and 99%." }
  );

export const UpdateCouponSchema = z
  .object({
    code: z.string().trim().min(3).max(30).regex(/^[A-Z0-9_-]+$/, "Coupon code must be uppercase alphanumeric").optional(),
    discountType: z.enum(["PERCENTAGE", "FIXED"]).optional(),
    discountValue: z.number().positive().optional(),
    minOrderValuePaise: z.number().int().nonnegative().optional(),
    maxDiscountPaise: z.number().int().positive().nullable().optional(),
    usageLimit: z.number().int().positive().optional(),
    expiresAt: z.string().datetime().nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .refine(
    (d) => d.discountType !== "PERCENTAGE" || d.discountValue === undefined || (d.discountValue >= 1 && d.discountValue <= 99),
    { message: "Percentage discount must be between 1% and 99%." }
  );

// -------------------------------------------------------------
// Milestone 4: Template Builder & Section Schemas
// -------------------------------------------------------------

export const TemplateSectionSchema = z.object({
  id: z.string().optional(),
  templateId: z.string().optional(),
  sectionType: z.string().min(1).max(50),
  title: z.string().min(1).max(100),
  order: z.number().int().min(1),
  isEnabled: z.boolean().default(true),
  settings: z.record(z.string(), z.any()).optional().default({}),
  fieldsSchema: z.record(z.string(), z.any()).optional().default({}),
});

export const SaveTemplateBuilderSchema = z.object({
  sections: z.array(TemplateSectionSchema).optional(),
  defaultFields: z.record(z.string(), z.any()).optional(),
  designConfig: z.record(z.string(), z.any()).optional(),
  changeSummary: z.string().max(250).optional().default("Updated builder configuration"),
});

export const ReorderSectionsSchema = z.object({
  sectionOrders: z.array(
    z.object({
      id: z.string().min(1),
      order: z.number().int().min(1),
    })
  ).min(1),
});

export const RestoreVersionSchema = z.object({
  versionNumber: z.number().int().min(1),
});

// -------------------------------------------------------------
// Milestone 7: Financial Management & Refund Schemas
// -------------------------------------------------------------

export const RefundPaymentSchema = z.object({
  reason: z.string().trim().min(5, "Refund reason must be at least 5 characters").max(500),
  localOnly: z.boolean().optional().default(false),
});

// -------------------------------------------------------------
// Milestone 8: Operations, Staff, Settings & Support Schemas
// -------------------------------------------------------------

const loginIdSchema = z
  .string()
  .trim()
  .min(3, "Login ID must be at least 3 characters.")
  .max(120, "Login ID is too long.")
  .refine((v) => !/\s/.test(v), "Login ID cannot contain spaces.");

export const CreateStaffSchema = z.object({
  email: loginIdSchema,
  name: z.string().trim().min(2).max(100),
  role: z.enum(["ADMIN", "FINANCE", "CONTENT_MANAGER", "SUPPORT"]),
  password: z.string().min(8, "Initial password must be at least 8 characters.").max(128),
  currentPassword: z.string().min(1).max(128).optional(),
  totpCode: z.string().trim().max(12).optional(),
});

export const UpdateStaffSchema = z.object({
  email: loginIdSchema.optional(),
  name: z.string().trim().min(2).max(100).optional(),
  role: z.enum(["ADMIN", "FINANCE", "CONTENT_MANAGER", "SUPPORT"]).optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(8, "New password must be at least 8 characters.").max(128).optional(),
  currentPassword: z.string().min(1).max(128).optional(),
  totpCode: z.string().trim().max(12).optional(),
});

export const UpdateAdminCredentialsSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required to verify your identity.").max(128),
    totpCode: z.string().trim().max(12).optional(),
    newEmail: loginIdSchema.optional(),
    name: z.string().trim().min(2, "Display name must be at least 2 characters.").max(100).optional(),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters.")
      .max(128, "New password is too long.")
      .optional(),
  })
  .refine(
    (data) => Boolean(data.newEmail || data.name || data.newPassword),
    { message: "Please provide a new Login ID, display name, or new password to update." }
  );

export const UpdateSettingsSchema = z.object({
  platformName: z.string().min(2).max(100).optional(),
  supportEmail: z.string().email().optional(),
  supportPhone: z.string().max(50).optional(),
  defaultCurrency: z.string().max(10).optional(),
  maintenanceMode: z.boolean().optional(),
  allowNewRegistrations: z.boolean().optional(),
  maxAudioUploadBytes: z.number().int().positive().optional(),
  maxImageUploadBytes: z.number().int().positive().optional(),
  maxVideoUploadBytes: z.number().int().positive().optional(),
});

export const CreateSupportTicketSchema = z.object({
  customerEmail: z.string().email(),
  subject: z.string().min(3).max(200),
  message: z.string().min(5).max(2000),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).default("MEDIUM"),
});

export const AddSupportReplySchema = z.object({
  message: z.string().min(2).max(2000),
});

export const UpdateSupportTicketSchema = z.object({
  status: z.enum(["OPEN", "IN_PROGRESS", "WAITING_FOR_CUSTOMER", "RESOLVED", "CLOSED"]).optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
  internalNotes: z.string().max(2000).optional(),
  assignedStaffId: z.string().optional(),
});

// -------------------------------------------------------------
// Meta Pixel, Conversions API (CAPI) & SEO Config Schemas
// -------------------------------------------------------------

export const UpdateMarketingConfigSchema = z.object({
  metaPixelId: z
    .string()
    .trim()
    .regex(/^$|^\d{10,20}$/, "Meta Pixel ID must be 10–20 digits.")
    .optional(),
  metaPixelEnabled: z.boolean().optional(),
  metaCapiEnabled: z.boolean().optional(),
  metaCapiIncludeMobileOrders: z.boolean().optional(),
  metaTestEventCode: z.string().trim().max(50).optional(),
  metaCapiAccessToken: z.string().trim().max(512).optional(),
  clearMetaCapiAccessToken: z.boolean().optional(),
  metaDomainVerification: z.string().trim().max(120).optional(),
  googleSiteVerification: z.string().trim().max(120).optional(),
  ga4MeasurementId: z
    .string()
    .trim()
    .regex(/^$|^G-[A-Z0-9]{6,20}$/i, "GA4 Measurement ID must look like G-XXXXXXXXXX.")
    .optional(),
  metaCatalogEnabled: z.boolean().optional(),
});

export const ClientMarketingEventSchema = z.object({
  eventName: z.enum(["PageView", "ViewContent", "CustomizeProduct", "AddToCart", "InitiateCheckout"]),
  eventId: z.string().min(8).max(120),
  eventSourceUrl: z.string().max(500).optional(),
  contentIds: z.array(z.string().max(100)).max(20).optional(),
  contentName: z.string().max(200).optional(),
  contentCategory: z.string().max(100).optional(),
  value: z.number().min(0).max(500000).optional(),
  currency: z.string().max(10).optional().default("INR"),
  attribution: MarketingAttributionSchema.optional(),
});

export const SiteVisitRecordSchema = z.object({
  path: z.string().min(1).max(300),
  referrer: z.string().max(500).optional(),
  utmSource: z.string().max(120).optional(),
});

export const AdminImportNginxLogsSchema = z.object({
  logText: z.string().min(1, "Please provide Nginx access log contents.").max(20 * 1024 * 1024),
  sourceName: z.string().trim().max(120).optional(),
  mode: z.enum(["merge", "replace_imported"]).optional().default("merge"),
  skipAfterLiveStart: z.boolean().optional().default(true),
});

// Safe URL helper (allows https://, http://, relative /path, or youaremine:// deep links; rejects javascript:/data:)
const SafeHttpOrRelativeUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (u) => !u || /^https?:\/\//i.test(u) || (u.startsWith("/") && !u.startsWith("//")),
    "URL must start with https://, http://, or a relative / path."
  );

const SafeDeepLinkSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (u) => !u || /^(?:https?:\/\/|youaremine:\/\/)/i.test(u) || (u.startsWith("/") && !u.startsWith("//")),
    "Deep link must use https://, youaremine://, or a relative / path."
  );

const AndroidBannerSchema = z.object({
  id: z.string().trim().min(1).max(100),
  title: z.string().trim().min(1).max(150),
  subtitle: z.string().trim().max(250).optional(),
  imageUrl: SafeHttpOrRelativeUrlSchema,
  targetUrl: SafeDeepLinkSchema,
  isActive: z.boolean(),
  order: z.number().int().min(0).max(1000),
});

export const UpdateAndroidConfigSchema = z.object({
  minSupportedVersion: z.string().trim().regex(/^\d+\.\d+\.\d+$/, "Version must be semver (e.g. 1.0.14)").optional(),
  latestVersion: z.string().trim().regex(/^\d+\.\d+\.\d+$/, "Version must be semver (e.g. 1.0.14)").optional(),
  forceUpdateRequired: z.boolean().optional(),
  forceUpdateMessage: z.string().trim().max(500).optional(),
  playStoreUrl: SafeHttpOrRelativeUrlSchema.optional(),
  announcementTitle: z.string().trim().max(150).optional(),
  announcementBody: z.string().trim().max(1000).optional(),
  announcementActive: z.boolean().optional(),
  featuredTemplateIds: z.array(z.string().trim().max(100)).max(50).optional(),
  featuredCollectionSlugs: z.array(z.string().trim().max(100)).max(50).optional(),
  hiddenCategorySlugs: z.array(z.string().trim().max(100)).max(50).optional(),
  banners: z.array(AndroidBannerSchema).max(30).optional(),
  releaseNotes: z
    .array(
      z.object({
        version: z.string().trim().max(40),
        releaseDate: z.string().trim().max(60),
        highlights: z.array(z.string().trim().max(250)).max(20),
      })
    )
    .max(30)
    .optional(),
});

export const SaveMusicTrackSchema = z.object({
  id: z.string().trim().max(100).optional(),
  number: z.number().int().min(1).max(10000).optional(),
  title: z.string().trim().min(1, "Track title is required").max(150),
  movie: z.string().trim().max(150).optional(),
  artist: z.string().trim().max(150).optional(),
  category: z.string().trim().max(80).optional(),
  tag: z.string().trim().max(100).optional(),
  source: SafeHttpOrRelativeUrlSchema.refine((v) => v.length > 0, "Audio source URL is required"),
  duration: z.number().min(0).max(36000).optional(),
  isCustomUpload: z.boolean().optional(),
});

export const CreateNotificationCampaignSchema = z.object({
  title: z.string().trim().min(2, "Notification title is required").max(150),
  body: z.string().trim().min(2, "Notification message is required").max(1000),
  platform: z.enum(["ALL", "WEB", "ANDROID"]).optional().default("ALL"),
  targetAudience: z.enum(["ALL_CUSTOMERS", "DRAFT_CREATORS", "PAID_CUSTOMERS"]).optional().default("ALL_CUSTOMERS"),
  deepLink: SafeDeepLinkSchema.optional(),
  status: z.enum(["DRAFT", "SCHEDULED", "SENT", "CANCELLED"]).optional().default("SENT"),
  scheduledAt: z.string().trim().max(80).optional(),
});

export const UpdateMediaImageSchema = z.object({
  url: SafeHttpOrRelativeUrlSchema.refine((v) => v.length > 0, "Image URL is required."),
  name: z.string().trim().max(200).optional(),
});

const CustomerPhoneSchema = z
  .string()
  .trim()
  .min(7, "Phone number is too short.")
  .max(20, "Phone number is too long.")
  .regex(/^[+0-9()\-\s]+$/, "Phone number contains invalid characters.");

export const CreateCustomerSchema = z.object({
  phone: CustomerPhoneSchema,
  email: z.string().trim().email("Invalid email address.").max(120).optional().or(z.literal("")),
  platform: z.enum(["WEBSITE", "ANDROID APP", "BOTH"]).optional().default("WEBSITE"),
  phoneVerified: z.boolean().optional().default(true),
  profileImageUrl: SafeHttpOrRelativeUrlSchema.optional(),
});

export const UpdateCustomerSchema = z.object({
  phone: CustomerPhoneSchema.optional(),
  phoneVerified: z.boolean().optional(),
  email: z.string().trim().email("Invalid email address.").max(120).optional().or(z.literal("")),
  isActive: z.boolean().optional(),
  platform: z.enum(["WEBSITE", "ANDROID APP", "BOTH"]).optional(),
  profileImageUrl: SafeHttpOrRelativeUrlSchema.optional(),
  profileImageUpdatedAt: z.string().trim().max(80).optional(),
});

export const AddCustomerNoteSchema = z.object({
  action: z.literal("add_note"),
  text: z.string().trim().min(1, "Note text is required.").max(2000, "Note text is too long."),
});

export const CreateMediaAssetSchema = z.object({
  name: z.string().trim().min(1, "Asset name is required.").max(150).optional().default("New Media Asset"),
  url: SafeHttpOrRelativeUrlSchema.refine((v) => v.length > 0, "Media URL is required."),
  type: z.enum(["IMAGE", "AUDIO", "VIDEO"]).optional().default("IMAGE"),
});

export const SuspendPublicationSchema = z.object({
  reason: z.string().trim().max(500, "Suspension reason is too long.").optional(),
});

export const EnableAdminTotpSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required to enable two-factor authentication."),
  setupToken: z
    .string()
    .trim()
    .min(20, "Invalid or expired 2FA setup token. Please start setup again.")
    .max(512, "Invalid 2FA setup token."),
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Please enter a valid 6-digit authenticator code."),
});

export const DisableAdminTotpSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required."),
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Please enter a valid 6-digit authenticator code."),
});


