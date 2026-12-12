export type OccasionCategory =
  | 'Birthday'
  | 'Wedding'
  | 'Engagement'
  | 'Valentine\'s Day'
  | 'Anniversary'
  | 'Baby Shower'
  | 'Graduation'
  | 'Festivals'
  | 'Thank You'
  | 'Congratulations'
  | 'Housewarming';

export interface WeddingEventItem {
  name: string;
  icon?: string;
  date?: string;
  when?: string;
  time: string;
  endTime?: string;
  venue?: string;
  where?: string;
  venueAddress?: string;
  map?: string;
  mapUrl?: string;
  note?: string;
  photo?: string | null;
  description?: string;
  order?: number;
}

export interface StoryMilestoneItem {
  title: string;
  date: string;
  description?: string;
  milestone?: string;
  tag?: string;
  image?: string | null;
}

export interface MemoryItem {
  id?: number;
  caption?: string;
  date: string;
  image?: string | null;
}

export interface EditableFields {
  eyebrow?: string;
  headline?: string;
  requestLine?: string;
  introLine?: string;
  venueLabel?: string;
  eventsHeading?: string;
  names: string;
  secondaryName?: string;
  date: string;
  time?: string;
  venue?: string;
  city?: string;
  venueAddress?: string;
  stayInfo?: string;
  mapUrl?: string;
  message: string;
  rsvp?: string;
  host?: string;
  tamilBlessing?: string;
  tamilTagline?: string;
  closingBlessing?: string;
  weddingDate?: string;
  ringsPhoto?: string;
  venuePhoto?: string;
  endPhoto?: string;
  photoUrl?: string;
  groomPhotoUrl?: string;
  bridePhotoUrl?: string;
  groomPhotoPositionX?: number;
  groomPhotoPositionY?: number;
  groomPhotoScale?: number;
  bridePhotoPositionX?: number;
  bridePhotoPositionY?: number;
  bridePhotoScale?: number;
  eldersBlessing?: string;
  lovingMemory?: string;
  littleOnes?: string;
  closingHeading?: string;
  closingNote?: string;
  heroVideoUrl?: string;
  programVideoUrl?: string;
  closingVideoUrl?: string;
  sceneImg1?: string;
  sceneImg2?: string;
  sceneImg9?: string;
  detailsHeading?: string;
  detail1Title?: string;
  detail1Body?: string;
  detail2Title?: string;
  detail2Body?: string;
  detail3Title?: string;
  detail3Body?: string;
  rsvpPrefix?: string;
  rsvpDeadline?: string;
  photoPositionY?: number;
  photoPositionX?: number;
  photoFit?: 'cover' | 'contain';
  photoScale?: number;
  brideParents?: string;
  groomParents?: string;
  sacredInvocation?: string;
  songTitle?: string;
  songSubtitle?: string;
  songCoverPhoto?: string;
  dressPhoto?: string;
  dressIntro?: string;
  dress1Title?: string;
  dress1Note?: string;
  dress2Title?: string;
  dress2Note?: string;
  dress3Title?: string;
  dress3Note?: string;
  travelLine1?: string;
  travelLine2?: string;
  stayTitle?: string;
  audioSource?: string;
  audioStartTime?: number;
  audioClipDuration?: number;
  letterMessage?: string;
  reasonsText?: string;
  events?: WeddingEventItem[];
  story?: StoryMilestoneItem[];
  memories?: MemoryItem[];
  [key: string]: any;
}

export interface DesignConfig {
  themeColor: string;
  textColor: string;
  accentColor: string;
  secondaryColor?: string;
  fontFamily: 'serif' | 'script' | 'sans' | 'modern';
  orientation: 'portrait' | 'square' | 'landscape';
  borderStyle: 'gold-floral' | 'minimal-gold' | 'ornate' | 'modern-double' | 'botanical' | 'traditional';
  hasPhoto?: boolean;
  bgTexture?: 'ivory-silk' | 'navy-luxury' | 'champagne-linen' | 'emerald-velvet' | 'rose-quartz' | 'royal-damask';
  layoutVariant?: 'classic-royal' | 'arch-monogram' | 'story-deck' | 'minimal-modern' | 'temple-heritage';
  aspectRatio?: 'portrait' | 'story' | 'square';
  decorations?: {
    cornerEmblems?: boolean;
    floralBorder?: boolean;
    goldDivider?: boolean;
    waxSeal?: boolean;
  };
  elementPositions?: Record<string, {
    x: number;
    y: number;
    fontSize?: number;
    fontFamily?: string;
    color?: string;
    align?: string;
    scale?: number;
    zIndex?: number;
    letterSpacing?: number;
    lineHeight?: number;
  }>;
}

export interface Template {
  id: string;
  slug: string;
  title: string;
  seoTitle?: string;
  seoDescription?: string;
  occasion: OccasionCategory;
  description: string;
  price: number;
  originalPrice?: number;
  originalPriceINR?: number;
  discountBadge?: string;
  isFree: boolean;
  isFeatured: boolean;
  isTrending?: boolean;
  rating: number;
  reviewsCount: number;
  previewImage: string;
  defaultFields: EditableFields;
  designConfig: DesignConfig;
  tags: string[];
  badge?: string;
  tier?: string;
  photoOption?: string;
  useItFor?: string;
  liveDemoUrl?: string;
  rendererId?: string;
  embedUrl?: string;
  customizeUrl?: string;
  stageBackdropUrl?: string;
  layoutVariant?: string;
  aspectRatio?: 'portrait' | 'story' | 'square';
  supportedSections?: string[];
}

export interface CartItem {
  template: Template;
  customization?: EditableFields;
  designConfig?: DesignConfig;
  customizedId?: string;
  quantity: number;
  draftId?: string;
}

export interface Order {
  id: string;
  date: string;
  customerName: string;
  customerEmail: string;
  items: {
    templateId: string;
    templateTitle: string;
    price: number;
    customization: EditableFields;
    designConfig: DesignConfig;
    downloadUrlPng?: string;
    downloadUrlPdf?: string;
  }[];
  totalAmount: number;
  discountAmount: number;
  finalAmount: number;
  paymentId: string;
  paymentStatus: 'completed' | 'pending' | 'failed';
  downloadCount: number;
}

