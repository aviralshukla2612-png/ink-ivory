/**
 * You Are Mine — Approved Template Renderer Registry
 *
 * Security & Architectural Guard:
 * Decouples database template configurations from executable React components.
 * Only pre-approved application renderers may be assigned or executed.
 * Uploading or executing arbitrary server/client scripts is strictly prohibited.
 */

export interface RendererDefinition {
  id: string;
  name: string;
  category: string;
  tier: "PREMIUM" | "SIGNATURE" | "DELUXE" | "ROYAL";
  description: string;
  targetRoute: string;
  supportedSections: string[];
  defaultPriceINR: number;
  previewThumbnail: string;
  isAvailable: boolean;
}

export const APPROVED_RENDERER_REGISTRY: Record<string, RendererDefinition> = {
  "midnight-promise": {
    id: "midnight-promise",
    name: "Midnight Promise",
    category: "Valentine's Day",
    tier: "PREMIUM",
    description: "Interactive Propose & Promise Day card with 6 photos, love letter, and custom music.",
    targetRoute: "/template-13",
    supportedSections: ["hero", "memories", "letter", "music"],
    defaultPriceINR: 299,
    previewThumbnail: "/images/templates/midnight-promise-card.jpg",
    isAvailable: true,
  },
  "eternal-rose": {
    id: "eternal-rose",
    name: "Eternal Rose",
    category: "Valentine's Day",
    tier: "PREMIUM",
    description: "Interactive 3D Rose Day card with 4 photos, love letter, and custom music.",
    targetRoute: "/template-14",
    supportedSections: ["hero", "memories", "letter", "music"],
    defaultPriceINR: 299,
    previewThumbnail: "/images/templates/eternal-rose-card.jpg",
    isAvailable: true,
  },
  "chocolate-day": {
    id: "chocolate-day",
    name: "Happy Chocolate Day",
    category: "Valentine's Day",
    tier: "PREMIUM",
    description: "Interactive Chocolate Day card with 6 photos, love letter, and custom music.",
    targetRoute: "/template-15",
    supportedSections: ["hero", "memories", "letter", "music"],
    defaultPriceINR: 299,
    previewThumbnail: "/images/templates/chocolate-day-card.jpg",
    isAvailable: true,
  },
  "teddy-day": {
    id: "teddy-day",
    name: "Happy Teddy Day",
    category: "Valentine's Day",
    tier: "PREMIUM",
    description: "Interactive Teddy Day card with 6 photos, love letter, and custom music.",
    targetRoute: "/template-16",
    supportedSections: ["hero", "memories", "letter", "music"],
    defaultPriceINR: 299,
    previewThumbnail: "/images/templates/teddy-day-card.jpg",
    isAvailable: true,
  },
  "wedding-night-island": {
    id: "wedding-night-island",
    name: "A Night to Remember 3D Island",
    category: "Wedding",
    tier: "ROYAL",
    description: "Interactive 3D moonlit island with floating memories, 5-photo gallery, personal letter, and custom music.",
    targetRoute: "/template-12",
    supportedSections: ["hero", "story", "memories", "music"],
    defaultPriceINR: 299,
    previewThumbnail: "/images/templates/a-night-to-remember-card.jpg",
    isAvailable: true,
  },
  "wedding-imperial-navy": {
    id: "wedding-imperial-navy",
    name: "Imperial Navy Moving Gate",
    category: "Wedding",
    tier: "PREMIUM",
    description: "Moving golden foil entrance doors with live sitar & shehnai soundtrack, events schedule, and family invites.",
    targetRoute: "/template-01",
    supportedSections: ["opening", "hero", "welcome", "story", "events", "venue", "family", "music", "closing"],
    defaultPriceINR: 299,
    previewThumbnail: "/images/templates/royal-navy-wedding-card.jpg",
    isAvailable: true,
  },
  "wedding-lake-palace": {
    id: "wedding-lake-palace",
    name: "Royal Lake Palace Heritage",
    category: "Wedding",
    tier: "SIGNATURE",
    description: "Regal lakeside pavilion aesthetic with lotus motifs, marigold garlands, and 8-section cinematic story timeline.",
    targetRoute: "/template-02",
    supportedSections: ["opening", "hero", "welcome", "story", "events", "venue", "gallery", "music", "closing"],
    defaultPriceINR: 299,
    previewThumbnail: "/images/templates/arjun-sia-heritage-card.jpg",
    isAvailable: true,
  },
  "wedding-temple-thirumanam": {
    id: "wedding-temple-thirumanam",
    name: "Thirumanam South Indian Temple Wedding",
    category: "Wedding",
    tier: "SIGNATURE",
    description: "Traditional temple wedding with auspicious Kanjeevaram silk doors, kolam mandap, and sacred muhurtham schedule.",
    targetRoute: "/template-03",
    supportedSections: ["opening", "hero", "welcome", "story", "events", "muhurtham", "family", "music", "closing"],
    defaultPriceINR: 299,
    previewThumbnail: "/images/templates/thirumanam-temple-card.jpg",
    isAvailable: true,
  },
  "wedding-paper-palace": {
    id: "wedding-paper-palace",
    name: "The Grand Udaipur Palace Wedding",
    category: "Wedding",
    tier: "ROYAL",
    description: "Interactive 3D opening doors, royal palace pop-up experience, scratch-off event reveal, flower garland stringing, and WhatsApp wishes.",
    targetRoute: "/template-04",
    supportedSections: ["opening", "hero", "letter", "palace-puzzle", "countdown", "events", "varmala", "wishes", "music", "closing"],
    defaultPriceINR: 299,
    previewThumbnail: "/images/templates/udaipur-palace-wedding-card.webp",
    isAvailable: true,
  },
  "wedding-traditional-tamil": {
    id: "wedding-traditional-tamil",
    name: "Traditional South Indian Tamil Wedding",
    category: "Wedding",
    tier: "SIGNATURE",
    description: "Authentic South Indian wedding featuring an interactive wax-sealed envelope gate, toran garlands, Muhurtham countdown, live atchathai flower shower, and a 5-chapter love story.",
    targetRoute: "/template-05",
    supportedSections: ["gate", "hero", "welcome", "story", "invitation", "celebrations", "venue", "music", "closing"],
    defaultPriceINR: 299,
    previewThumbnail: "/images/templates/traditional-south-indian/hero.jpg",
    isAvailable: true,
  },
  "wedding-terrace-palace": {
    id: "wedding-terrace-palace",
    name: "Lakeside Terrace Palace Wedding",
    category: "Wedding",
    tier: "SIGNATURE",
    description: "Hand-painted lakeside palace terrace watercolor story deck featuring silk ribbon & lotus wax-seal gate, 5 ceremony chapters, replaceable groom & bride portraits, and full invitation card.",
    targetRoute: "/template-06",
    supportedSections: ["gate", "cover", "story", "events", "family", "venue", "rsvp", "music"],
    defaultPriceINR: 299,
    previewThumbnail: "/images/templates/lakeside-palace-card.webp",
    isAvailable: true,
  },
  "wedding-mughal-archway": {
    id: "wedding-mughal-archway",
    name: "Royal Mughal Archway Wedding",
    category: "Wedding",
    tier: "ROYAL",
    description: "Cinematic embossed floral damask envelope with 3D rose wax seal, courtyard forward camera dolly, candlelit Mughal marble archway, and staggered calligraphy cards.",
    targetRoute: "/template-07",
    supportedSections: ["envelope", "hero", "date", "events", "rsvp", "music"],
    defaultPriceINR: 299,
    previewThumbnail: "/images/templates/mughal-archway-card.webp",
    isAvailable: true,
  },
  "wedding-jaipur-story": {
    id: "wedding-jaipur-story",
    name: "Royal Jaipur Palace Animated Story",
    category: "Wedding",
    tier: "ROYAL",
    description: "Cinematic 19-scene hand-illustrated Jaipur royal palace wedding story movie with virtual camera pans, Mehndi/Haldi/Sangeet/Baraat/Varmala scenes, replaceable Bride & Groom portraits, and Alfaaz soundtrack.",
    targetRoute: "/template-08",
    supportedSections: ["gate", "ganesha", "invite", "events", "couple", "ceremony", "closing", "music"],
    defaultPriceINR: 299,
    previewThumbnail: "/images/templates/jaipur-royal-story-card.webp",
    isAvailable: true,
  },
  "wedding-editorial-video": {
    id: "wedding-editorial-video",
    name: "Black & Gold Editorial Video Wedding",
    category: "Wedding",
    tier: "ROYAL",
    description: "Matte black cotton-paper envelope with antique gold wax seal gliding open into 3 replaceable sunset videos/photos, Program timeline, Details, and editorial Save the Date.",
    targetRoute: "/template-09",
    supportedSections: ["envelope", "hero", "events", "details", "closing", "music"],
    defaultPriceINR: 299,
    previewThumbnail: "/images/templates/editorial-video-card-v3.webp",
    isAvailable: true,
  },
  "wedding-storybook-lotus": {
    id: "wedding-storybook-lotus",
    name: "Royal Lotus Wedding Invitation",
    category: "Wedding",
    tier: "ROYAL",
    description: "Interactive 9-slide WhatsApp Status–style Indian wedding invitation with 3D carved temple doors, Lord Ganesh blessing, couple on glowing lotus, Haldi/Mehndi/Sangeet/Baraat/Wedding/Reception plates, replaceable scene images, and Din Shagna Da soundtrack.",
    targetRoute: "/template-10",
    supportedSections: ["gate", "ganesh", "couple", "events", "closing", "music"],
    defaultPriceINR: 299,
    previewThumbnail: "/images/templates/lotus-temple-story-card.webp",
    isAvailable: true,
  },
  "birthday-interactive": {
    id: "birthday-interactive",
    name: "Interactive Birthday Surprise",
    category: "Birthday",
    tier: "DELUXE",
    description: "Interactive candle blowing, polaroid memories gallery, wax-sealed personal letter, and 3D gift box opening.",
    targetRoute: "/birthday",
    supportedSections: ["opening", "hero", "candle-blow", "gallery", "letter", "gift-box", "music"],
    defaultPriceINR: 349,
    previewThumbnail: "/images/birthday/birthday-preview-card.jpg",
    isAvailable: true,
  },
  "valentine-proposal": {
    id: "valentine-proposal",
    name: "Will You Be My Valentine? Love Letter",
    category: "Valentine's Day",
    tier: "PREMIUM",
    description: "Romantic digital love letter with interactive YES/NO proposal buttons and custom love story chapters.",
    targetRoute: "/valentine",
    supportedSections: ["opening", "hero", "letter", "proposal-question", "gallery", "music"],
    defaultPriceINR: 399,
    previewThumbnail: "/images/valentine/valentine-preview-card.jpg",
    isAvailable: true,
  },
  "date-planner-interactive": {
    id: "date-planner-interactive",
    name: "Our Date Planner Interactive Experience",
    category: "Valentine's Day",
    tier: "SIGNATURE",
    description: "Interactive romantic date book allowing selection of date, timing, activity, dining, and auto-dispatch to WhatsApp.",
    targetRoute: "/date-planner",
    supportedSections: ["opening", "hero", "calendar", "time-slot", "activity", "cuisine", "vibe", "summary"],
    defaultPriceINR: 349,
    previewThumbnail: "/images/date-planner/sunset-date.jpg",
    isAvailable: true,
  },
};

/**
 * Validates whether a renderer identifier is approved in the registry.
 */
export function isApprovedRenderer(rendererId: string): boolean {
  return Boolean(APPROVED_RENDERER_REGISTRY[rendererId]?.isAvailable);
}

/**
 * Returns all approved renderers as a list for dropdown selectors.
 */
export function getApprovedRenderersList(): RendererDefinition[] {
  return Object.values(APPROVED_RENDERER_REGISTRY);
}

/**
 * Resolves the preview route for a given renderer ID and custom query payload.
 */
export function resolveRendererPreviewUrl(rendererId: string, customParams?: Record<string, string>): string {
  const def = APPROVED_RENDERER_REGISTRY[rendererId];
  const baseUrl = def ? def.targetRoute : "/template-01";

  if (!customParams || Object.keys(customParams).length === 0) {
    return `${baseUrl}?mode=preview`;
  }

  const query = new URLSearchParams({ mode: "preview", ...customParams });
  return `${baseUrl}?${query.toString()}`;
}
