'use client';

import React from 'react';
import {
  AlertCircle,
  Calendar,
  Camera,
  Check,
  Clock,
  Eye,
  Heart,
  Loader2,
  MapPin,
  MoveHorizontal,
  MoveVertical,
  Music,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  Users,
  Video,
  ZoomIn,
} from 'lucide-react';
import { EditableFields } from '@/types';
import { AccordionStep, CARD_LANGUAGES } from './StudioAccordion';
import { splitNamesPair } from '@/utils/coupleNames';

export { splitNamesPair };

export type AccordionStepId =
  | 'names'
  | 'when_where'
  | 'family'
  | 'photos'
  | 'words'
  | 'music';

export interface TemplatePhotoConfig {
  hasHeroPhoto: boolean;
  hasCouplePortraits?: boolean;
  hasVideoSlots?: boolean;
  hasSceneImages?: boolean;
  heroLabel: string;
  heroHint: string;
  supportsFraming: boolean;
  hasCornerPhoto: boolean;
  hasFeaturePhotos: boolean;
  eventPhotoMode: 'none' | 'template-02' | 'template-05' | 'template-11';
  storyCount: number;
  memoryCount: number;
  galleryCount: number;
  totalSlots: number;
}

export function getTemplatePhotoConfig(templateKey: string): TemplatePhotoConfig {
  switch (templateKey) {
    case 'template-01':
    case 'template-04':
      return {
        hasHeroPhoto: false,
        heroLabel: '',
        heroHint: '',
        supportsFraming: false,
        hasCornerPhoto: false,
        hasFeaturePhotos: false,
        eventPhotoMode: 'none',
        storyCount: 0,
        memoryCount: 0,
        galleryCount: 0,
        totalSlots: 0,
      };
    case 'template-02':
      return {
        hasHeroPhoto: false,
        heroLabel: '',
        heroHint: '',
        supportsFraming: false,
        hasCornerPhoto: false,
        hasFeaturePhotos: false,
        eventPhotoMode: 'template-02',
        storyCount: 0,
        memoryCount: 0,
        galleryCount: 0,
        totalSlots: 5,
      };
    case 'template-03':
      return {
        hasHeroPhoto: true,
        heroLabel: 'Main Couple Portrait',
        heroHint: 'Displays inside the golden temple arch above your names.',
        supportsFraming: true,
        hasCornerPhoto: false,
        hasFeaturePhotos: false,
        eventPhotoMode: 'none',
        storyCount: 0,
        memoryCount: 0,
        galleryCount: 0,
        totalSlots: 1,
      };
    case 'template-05':
      return {
        hasHeroPhoto: true,
        heroLabel: 'Main Couple Portrait',
        heroHint: 'Full-screen entrance & hero backdrop with framing controls.',
        supportsFraming: true,
        hasCornerPhoto: false,
        hasFeaturePhotos: true,
        eventPhotoMode: 'template-05',
        storyCount: 5,
        memoryCount: 0,
        galleryCount: 0,
        totalSlots: 13,
      };
    case 'template-06':
      return {
        hasHeroPhoto: false,
        hasCouplePortraits: true,
        heroLabel: 'Groom & Bride Portraits',
        heroHint: 'Replace the watercolor Groom & Bride with your own photos across every ceremony.',
        supportsFraming: true,
        hasCornerPhoto: false,
        hasFeaturePhotos: false,
        eventPhotoMode: 'none',
        storyCount: 0,
        memoryCount: 0,
        galleryCount: 0,
        totalSlots: 2,
      };
    case 'template-07':
      return {
        hasHeroPhoto: false,
        hasCouplePortraits: false,
        heroLabel: 'Mughal Palace Archway Art',
        heroHint: 'This cinematic design uses bespoke illustrated Mughal archway and embossed envelope art — customize all names, parents, dates, venues, ceremonies, and music live.',
        supportsFraming: false,
        hasCornerPhoto: false,
        hasFeaturePhotos: false,
        eventPhotoMode: 'none',
        storyCount: 0,
        memoryCount: 0,
        galleryCount: 0,
        totalSlots: 0,
      };
    case 'template-08':
      return {
        hasHeroPhoto: false,
        hasCouplePortraits: true,
        heroLabel: 'Groom & Bride Portraits',
        heroHint: 'Upload custom Bride & Groom portraits to appear inside royal gold frames across the Couple & Ceremony scenes (with X/Y/Zoom framing).',
        supportsFraming: true,
        hasCornerPhoto: false,
        hasFeaturePhotos: false,
        eventPhotoMode: 'none',
        storyCount: 0,
        memoryCount: 0,
        galleryCount: 0,
        totalSlots: 2,
      };
    case 'template-09':
      return {
        hasHeroPhoto: false,
        hasCouplePortraits: false,
        hasVideoSlots: true,
        heroLabel: 'Background Videos & Clips',
        heroHint: 'Replace any of the 3 editorial sunset videos with your own MP4/MOV clips or couple photos.',
        supportsFraming: false,
        hasCornerPhoto: false,
        hasFeaturePhotos: false,
        eventPhotoMode: 'none',
        storyCount: 0,
        memoryCount: 0,
        galleryCount: 0,
        totalSlots: 3,
      };
    case 'template-10':
      return {
        hasHeroPhoto: false,
        hasCouplePortraits: false,
        hasSceneImages: true,
        heroLabel: 'All 9 Story Scene Images',
        heroHint: 'Replace Ganesh opening, Couple lotus, every Ceremony scene, and Closing scene live.',
        supportsFraming: false,
        hasCornerPhoto: false,
        hasFeaturePhotos: false,
        eventPhotoMode: 'none',
        storyCount: 0,
        memoryCount: 0,
        galleryCount: 0,
        totalSlots: 9,
      };
    case 'template-11':
      return {
        hasHeroPhoto: false,
        hasCouplePortraits: false,
        heroLabel: 'Couple Gallery, Venue, Dress Code & Ceremony Photos',
        heroHint: 'Upload couple portraits, venue art, dress code, song cover & ceremony photos live.',
        supportsFraming: false,
        hasCornerPhoto: false,
        hasFeaturePhotos: false,
        eventPhotoMode: 'template-11',
        storyCount: 0,
        memoryCount: 0,
        galleryCount: 4,
        totalSlots: 10,
      };
    case 'birthday':
      return {
        hasHeroPhoto: true,
        heroLabel: 'Birthday Star Portrait',
        heroHint: 'Hero circular keepsake portrait & framing sliders.',
        supportsFraming: true,
        hasCornerPhoto: false,
        hasFeaturePhotos: false,
        eventPhotoMode: 'none',
        storyCount: 0,
        memoryCount: 4,
        galleryCount: 0,
        totalSlots: 5,
      };
    case 'valentine':
      return {
        hasHeroPhoto: false,
        heroLabel: '',
        heroHint: '',
        supportsFraming: false,
        hasCornerPhoto: false,
        hasFeaturePhotos: false,
        eventPhotoMode: 'none',
        storyCount: 5,
        memoryCount: 0,
        galleryCount: 6,
        totalSlots: 11,
      };
    case 'date-planner':
      return {
        hasHeroPhoto: true,
        heroLabel: 'Main Date Photo',
        heroHint: 'Hero portrait & floating rose-candle moment.',
        supportsFraming: true,
        hasCornerPhoto: true,
        hasFeaturePhotos: false,
        eventPhotoMode: 'none',
        storyCount: 0,
        memoryCount: 0,
        galleryCount: 0,
        totalSlots: 2,
      };
    case 'template-12':
      return {
        hasHeroPhoto: false,
        heroLabel: '',
        heroHint: '',
        supportsFraming: false,
        hasCornerPhoto: false,
        hasFeaturePhotos: false,
        eventPhotoMode: 'none',
        storyCount: 0,
        memoryCount: 0,
        galleryCount: 5,
        totalSlots: 5,
      };
    case 'template-13':
      return {
        hasHeroPhoto: false,
        heroLabel: '',
        heroHint: '',
        supportsFraming: false,
        hasCornerPhoto: false,
        hasFeaturePhotos: false,
        eventPhotoMode: 'none',
        storyCount: 0,
        memoryCount: 0,
        galleryCount: 6,
        totalSlots: 6,
      };
    case 'template-14':
      return {
        hasHeroPhoto: false,
        heroLabel: '',
        heroHint: '',
        supportsFraming: false,
        hasCornerPhoto: false,
        hasFeaturePhotos: false,
        eventPhotoMode: 'none',
        storyCount: 0,
        memoryCount: 0,
        galleryCount: 4,
        totalSlots: 4,
      };
    case 'template-15':
    case 'template-16':
      return {
        hasHeroPhoto: false,
        heroLabel: '',
        heroHint: '',
        supportsFraming: false,
        hasCornerPhoto: false,
        hasFeaturePhotos: false,
        eventPhotoMode: 'none',
        storyCount: 0,
        memoryCount: 0,
        galleryCount: 6,
        totalSlots: 6,
      };
    default:
      return {
        hasHeroPhoto: false,
        heroLabel: '',
        heroHint: '',
        supportsFraming: false,
        hasCornerPhoto: false,
        hasFeaturePhotos: false,
        eventPhotoMode: 'none',
        storyCount: 0,
        memoryCount: 0,
        galleryCount: 0,
        totalSlots: 0,
      };
  }
}

const T5_DEFAULT_STORIES = [
  {
    num: 1,
    title: 'One match away',
    sub: 'from forever',
    desc: 'A little swipe, a matrimony match, and two cities suddenly felt a little closer. Chennai met Bengaluru, and a simple hello began a story neither had planned but both were ready to discover.',
  },
  {
    num: 2,
    title: 'A message that stayed',
    sub: 'hello, from a screen',
    desc: 'A first message turned into easy conversation, and a smile every time the phone lit up.',
  },
  {
    num: 3,
    title: 'Chennai to Bengaluru',
    sub: 'one call at a time',
    desc: 'Different cities, busy days, and conversations that never seemed long enough. With every call and every shared laugh, the miles mattered a little less.',
  },
  {
    num: 4,
    title: 'Oh Manapenne!',
    sub: 'a first hello',
    desc: 'A warm welcome, a little nervousness, filter coffee, and smiles that said more than words. The first meeting made the possibility of a shared future feel wonderfully real.',
  },
  {
    num: 5,
    title: 'Nichayathartham',
    sub: 'a promise made',
    desc: 'With blessings from both families, a promise was celebrated and the next chapter began to take shape with joy, tradition, and hearts full of hope.',
  },
];

const DEFAULT_WEDDING_EVENTS = [
  { name: 'Haldi', icon: 'haldi', date: 'Friday, 12 February 2027', time: '10:00 AM', venue: 'Family home, Jaipur' },
  { name: 'Mehendi', icon: 'mehendi', date: 'Friday, 12 February 2027', time: '4:00 PM', venue: 'The courtyard, Jaipur' },
  { name: 'Sangeet', icon: 'sangeet', date: 'Friday, 12 February 2027', time: '8:00 PM', venue: 'Rooftop lawns, Jaipur' },
  { name: 'Wedding', icon: 'wedding', date: 'Saturday, 13 February 2027', time: '7:30 PM', venue: 'Rambagh Palace, Jaipur' },
  { name: 'Reception', icon: 'reception', date: 'Sunday, 14 February 2027', time: '8:00 PM', venue: 'Rambagh Palace, Jaipur' },
];

const DEFAULT_VALENTINE_STORIES = [
  { title: 'The Day We Met', date: '14 February 2024', description: 'A quiet café, an accidental glance across the room...' },
  { title: 'Our First Conversation', date: '20 February 2024', description: 'Three hours melted away in minutes...' },
  { title: 'Our First Road Trip', date: '18 June 2024', description: 'Driving up the misty hill roads with the windows down...' },
  { title: 'The Little Everyday Things', date: '12 November 2024', description: 'Midnight ice cream runs, cooking dinners together...' },
  { title: 'Today & All Our Tomorrows', date: '14 February 2026', description: 'Standing right here, asking you the simplest question...' },
];

const DEFAULT_BIRTHDAY_MEMORIES = [
  { caption: "That spontaneous sunset walk where we couldn't stop laughing.", date: 'Spring Evening' },
  { caption: 'Coffee dates that turn into hours of heartfelt conversations.', date: 'Autumn Days' },
  { caption: 'Under fairy lights, celebrating how magical life can be with you.', date: 'December Magic' },
  { caption: "Here's to another year of dreams, joy, and unforgettable stories.", date: 'Golden Hour' },
];

export interface StudioDetailsStepsProps {
  templateKey: string;
  fields: EditableFields;
  defaultEvents?: any[];
  photoConfig: TemplatePhotoConfig;
  openStep: AccordionStepId | null;
  setOpenStep: (step: AccordionStepId | null) => void;
  handleFieldChange: (key: keyof EditableFields, value: any) => void;
  updateNamesAndJoiner: (patch: {
    firstName?: string;
    secondName?: string;
    nameJoiner?: string;
    cardLanguage?: string;
  }) => void;
  handleEventChange: (index: number, key: string, value: string) => void;
  handleAddEvent: () => void;
  handleRemoveEvent: (index: number) => void;
  handleStoryChange: (index: number, key: string, value: string) => void;
  handleMemoryChange: (index: number, key: string, value: string) => void;
  handleGenericImageUpload: (
    fieldKey: string,
    file: File,
    eventIndex?: number,
    itemType?: 'event' | 'story' | 'memory' | 'gallery'
  ) => void;
  handleVideoOrPhotoUpload?: (
    fieldKey: 'heroVideoUrl' | 'programVideoUrl' | 'closingVideoUrl',
    file: File
  ) => void;
  genericUploadProgress: Record<string, boolean>;
  renderItemPhotoUploader: (opts: {
    previewSrc: string;
    label: string;
    progressKey: string;
    uploadFieldKey: string;
    index?: number;
    itemType?: 'event' | 'story' | 'memory' | 'gallery';
    onClear?: () => void;
  }) => React.ReactNode;
  focusPreviewSection: (
    section: string,
    meta?: { eventIndex?: number; eventName?: string; itemIndex?: number }
  ) => void;
  photoInputRef: React.RefObject<HTMLInputElement | null>;
  handlePhotoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  isUploadingPhoto: boolean;
  photoUploadSuccess: string | null;
  photoUploadError: string | null;
  customPhotoUrlInput: string;
  setCustomPhotoUrlInput: (val: string) => void;
  handleApplyCustomPhotoUrl: () => void;
  getEffectivePhoto: () => string;
  isPlayingAudio: boolean;
  toggleAudioPreview: () => void;
  formatSeconds: (sec: number) => string;
  onOpenMusicTab: () => void;
  activeHighlightSlot?: string | null;
}

export function StudioDetailsSteps({
  templateKey,
  fields,
  defaultEvents,
  photoConfig,
  openStep,
  setOpenStep,
  handleFieldChange,
  updateNamesAndJoiner,
  handleEventChange,
  handleAddEvent,
  handleRemoveEvent,
  handleStoryChange,
  handleMemoryChange,
  handleGenericImageUpload,
  handleVideoOrPhotoUpload,
  genericUploadProgress,
  renderItemPhotoUploader,
  focusPreviewSection,
  photoInputRef,
  handlePhotoUpload,
  isUploadingPhoto,
  photoUploadSuccess,
  photoUploadError,
  customPhotoUrlInput,
  setCustomPhotoUrlInput,
  handleApplyCustomPhotoUrl,
  getEffectivePhoto,
  isPlayingAudio,
  toggleAudioPreview,
  formatSeconds,
  onOpenMusicTab,
  activeHighlightSlot = null,
}: StudioDetailsStepsProps) {
  const isWedding =
    templateKey !== 'valentine' &&
    templateKey !== 'birthday' &&
    templateKey !== 'date-planner' &&
    templateKey !== 'template-12' &&
    templateKey !== 'template-13' &&
    templateKey !== 'template-14' &&
    templateKey !== 'template-15' &&
    templateKey !== 'template-16';

  const hasFamilyStep =
    templateKey !== 'valentine' &&
    templateKey !== 'template-09' &&
    templateKey !== 'template-12' &&
    templateKey !== 'template-13' &&
    templateKey !== 'template-14' &&
    templateKey !== 'template-15' &&
    templateKey !== 'template-16';
  const hasPhotoStep = photoConfig.totalSlots > 0;

  let nextNum = 1;
  const stepNum = {
    names: nextNum++,
    when_where: nextNum++,
    family: hasFamilyStep ? nextNum++ : 0,
    photos: hasPhotoStep ? nextNum++ : 0,
    words: nextNum++,
    music: nextNum++,
  };

  const activeLangCode = fields.cardLanguage || 'en';
  const activeLang =
    CARD_LANGUAGES.find((l) => l.code === activeLangCode) || CARD_LANGUAGES[0];

  const [fallbackFirst, fallbackSecond] = splitNamesPair(fields.names);
  const firstVal =
    fields.firstName !== undefined ? String(fields.firstName) : fallbackFirst;
  const secondVal =
    fields.secondName !== undefined ? String(fields.secondName) : fallbackSecond;
  const joinerVal =
    fields.nameJoiner !== undefined ? String(fields.nameJoiner) : '&';

  const evList =
    fields.events && fields.events.length > 0
      ? fields.events
      : defaultEvents && defaultEvents.length > 0
        ? defaultEvents
        : DEFAULT_WEDDING_EVENTS;

  const storyList =
    fields.story && fields.story.length > 0
      ? fields.story
      : DEFAULT_VALENTINE_STORIES;

  const memList =
    fields.memories && fields.memories.length > 0
      ? fields.memories
      : DEFAULT_BIRTHDAY_MEMORIES;

  const firstLabel =
    templateKey === 'birthday'
      ? 'Birthday Star name'
      : templateKey === 'date-planner'
        ? 'Partner name (To)'
        : templateKey === 'valentine'
          ? 'Your name (From)'
          : 'First name';

  const secondLabel =
    templateKey === 'birthday'
      ? 'Wisher / From name'
      : templateKey === 'date-planner'
        ? 'Your name (From)'
        : templateKey === 'valentine'
          ? 'Partner name (To)'
          : 'Second name';

  const hlClass = (slotId: string) =>
    activeHighlightSlot === slotId
      ? 'ring-2 ring-[#C9A24B] bg-[#FFF8EB] shadow-md rounded-xl transition-all duration-300'
      : 'transition-all duration-300';

  const toggle = (id: AccordionStepId, focusTarget?: string) => {
    const opening = openStep !== id;
    setOpenStep(opening ? id : null);
    if (opening && focusTarget) {
      focusPreviewSection(focusTarget);
    }
  };

  return (
    <div className="space-y-3">
      {/* ========================================================== */}
      {/* STEP 1: NAMES (Matches Screenshot 2 in Ivory & Gold theme) */}
      {/* ========================================================== */}
      <AccordionStep
        stepNumber={stepNum.names}
        title="Names"
        subtitle={[firstVal, joinerVal, secondVal].filter(Boolean).join(' ') || 'Couple & card language'}
        isOpen={openStep === 'names'}
        onToggle={() => toggle('names', 'hero')}
      >
        <div
          id="studio-slot-names"
          onFocusCapture={() => focusPreviewSection('hero')}
          className={`space-y-4 ${hlClass('studio-slot-names')}`}
        >
          {/* Card Language Selector Pills */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#5C4523]">
              Card language
            </label>
            <div className="flex flex-wrap gap-2">
              {CARD_LANGUAGES.map((lang) => {
                const selected = activeLang.code === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() =>
                      updateNamesAndJoiner({
                        cardLanguage: lang.code,
                        nameJoiner: lang.defaultJoiner,
                      })
                    }
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-all inline-flex items-center gap-1.5 cursor-pointer ${selected
                      ? 'bg-[#F5EEDB] border-[#A77B35] text-[#6B4E23] font-semibold shadow-2xs'
                      : 'bg-white border-[#E4D8BA] text-[#5C4523] hover:border-[#A77B35]/60 hover:bg-[#FAF7F2]'
                      }`}
                  >
                    <span>{lang.label}</span>
                    {selected && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#A77B35]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* First name * + counter */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[#2C2114]">
                {firstLabel} <span className="text-[#B51F3B]">*</span>
              </label>
              <span className="text-[11px] font-mono text-[#8F6E3B]">
                {firstVal.length}/24
              </span>
            </div>
            <input
              type="text"
              maxLength={24}
              value={firstVal}
              onChange={(e) => updateNamesAndJoiner({ firstName: e.target.value })}
              placeholder={activeLang.firstPlaceholder}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] text-[#2C2114] placeholder:text-[#A4917A] focus:outline-none focus:border-[#A77B35] focus:ring-2 focus:ring-[#A77B35]/20 transition-all"
            />
          </div>

          {/* Between the names + Optional + quick chips */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#2C2114]">
              Between the names{' '}
              <span className="text-[11px] font-normal text-[#7A634E] ml-1">
                Optional
              </span>
            </label>
            <input
              type="text"
              maxLength={12}
              value={joinerVal}
              onChange={(e) =>
                updateNamesAndJoiner({ nameJoiner: e.target.value })
              }
              placeholder={activeLang.defaultJoiner}
              className="w-full sm:w-2/3 px-3.5 py-2 text-sm rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] text-[#2C2114] placeholder:text-[#A4917A] focus:outline-none focus:border-[#A77B35] focus:ring-2 focus:ring-[#A77B35]/20 transition-all"
            />
            <div className="flex items-center gap-2 flex-wrap pt-0.5">
              <Sparkles className="w-3.5 h-3.5 text-[#A77B35] shrink-0" />
              {activeLang.joiners.map((chip) => {
                const isChipActive = joinerVal.trim() === chip;
                return (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => updateNamesAndJoiner({ nameJoiner: chip })}
                    className={`px-3.5 py-1 rounded-full text-xs border transition-all cursor-pointer ${isChipActive
                      ? 'bg-[#F5EEDB] border-[#A77B35] text-[#6B4E23] font-semibold'
                      : 'bg-white border-[#E4D8BA] text-[#5C4523] hover:border-[#A77B35]/60'
                      }`}
                  >
                    {chip}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Second name * + counter */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[#2C2114]">
                {secondLabel} <span className="text-[#B51F3B]">*</span>
              </label>
              <span className="text-[11px] font-mono text-[#8F6E3B]">
                {secondVal.length}/24
              </span>
            </div>
            <input
              type="text"
              maxLength={24}
              value={secondVal}
              onChange={(e) =>
                updateNamesAndJoiner({ secondName: e.target.value })
              }
              placeholder={activeLang.secondPlaceholder}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] text-[#2C2114] placeholder:text-[#A4917A] focus:outline-none focus:border-[#A77B35] focus:ring-2 focus:ring-[#A77B35]/20 transition-all"
            />
          </div>
        </div>
      </AccordionStep>

      {/* ========================================================== */}
      {/* STEP 2: WHEN AND WHERE                                     */}
      {/* ========================================================== */}
      <AccordionStep
        stepNumber={stepNum.when_where}
        title="When and where"
        subtitle={
          templateKey === 'valentine'
            ? 'Date, place & love story timeline'
            : templateKey === 'birthday'
              ? 'Birthday date, venue & memories'
              : templateKey === 'date-planner'
                ? 'Date evening, time & location'
                : 'Wedding'
        }
        badge={
          isWedding
            ? `${evList.length} ${evList.length === 1 ? 'Function' : 'Functions'}`
            : undefined
        }
        isOpen={openStep === 'when_where'}
        onToggle={() => toggle('when_where', 'details')}
      >
        <div
          id="studio-slot-when_where"
          onFocusCapture={() => focusPreviewSection('details')}
          className={`space-y-4 ${hlClass('studio-slot-when_where')}`}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#49341F] mb-1">
                {templateKey === 'valentine'
                  ? 'Special Date'
                  : templateKey === 'birthday'
                    ? 'Birthday Date'
                    : templateKey === 'date-planner'
                      ? 'Proposed Date'
                      : 'Wedding Date'}
              </label>
              <input
                type="text"
                value={fields.date || ''}
                onChange={(e) => handleFieldChange('date', e.target.value)}
                placeholder="e.g. Saturday, 13 February 2027"
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
              />
            </div>

            {templateKey !== 'valentine' && (
              <div>
                <label className="block text-xs font-semibold text-[#49341F] mb-1">
                  {templateKey === 'date-planner' ? 'Preferred Time' : 'Muhurat / Time'}
                </label>
                <input
                  type="text"
                  value={fields.time || ''}
                  onChange={(e) => handleFieldChange('time', e.target.value)}
                  placeholder="e.g. 6:30 PM Onwards"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#49341F] mb-1">
                {templateKey === 'date-planner' ? 'Starting Location / Idea' : 'Venue'}
              </label>
              <input
                type="text"
                value={fields.venue || ''}
                onChange={(e) => handleFieldChange('venue', e.target.value)}
                placeholder="e.g. Rambagh Palace, Jaipur"
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
              />
            </div>

            {templateKey !== 'date-planner' && templateKey !== 'valentine' && (
              <div>
                <label className="block text-xs font-semibold text-[#49341F] mb-1">
                  City &amp; State
                </label>
                <input
                  type="text"
                  value={fields.city || ''}
                  onChange={(e) => handleFieldChange('city', e.target.value)}
                  placeholder="e.g. Jaipur, Rajasthan"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                />
              </div>
            )}

            {(templateKey === 'template-07' || templateKey === 'template-09' || templateKey === 'template-11') && (
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#49341F] mb-1">
                  Google Maps Directions Link (Optional)
                </label>
                <input
                  type="url"
                  value={fields.mapUrl || ''}
                  onChange={(e) => handleFieldChange('mapUrl', e.target.value)}
                  placeholder={
                    templateKey === 'template-09'
                      ? 'https://maps.google.com/?q=8221+Sunset+Blvd+West+Hollywood'
                      : templateKey === 'template-11'
                        ? 'https://maps.google.com/?q=Udaipur+City+Palace'
                        : 'https://maps.google.com/?q=Al+Zahiya+Wedding+Hall+Dubai'
                  }
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                />
              </div>
            )}
          </div>

          {/* Wedding Ceremony Itinerary (NO forced images inside functions!) */}
          {isWedding && (
            <div className="pt-3 border-t border-[#EFE7D5] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[#8F6E3B] uppercase tracking-wider flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#A77B35]" />
                  <span>Functions &amp; Itinerary</span>
                </span>
                <span className="text-[10.5px] text-[#7A634E]">
                  Click any function to jump left preview
                </span>
              </div>

              <div className="space-y-2.5">
                {evList.map((ev: any, idx: number) => (
                  <div
                    key={idx}
                    id={`studio-slot-event-edit-${idx}`}
                    onClick={() =>
                      focusPreviewSection('event', {
                        eventIndex: idx,
                        eventName: ev.name || '',
                      })
                    }
                    onFocusCapture={() =>
                      focusPreviewSection('event', {
                        eventIndex: idx,
                        eventName: ev.name || '',
                      })
                    }
                    className={`p-3 bg-[#FAF7F0] border border-[#E4D8BA] rounded-xl space-y-2 focus-within:border-[#A77B35] hover:border-[#C9B288] ${hlClass(`studio-slot-event-edit-${idx}`)}`}
                  >
                    <div className="flex items-center justify-between pb-1 border-b border-[#EFE7D5]">
                      <span className="text-xs font-serif font-bold text-[#2C2114]">
                        {idx + 1}. {ev.name || `Function ${idx + 1}`}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            focusPreviewSection('event', {
                              eventIndex: idx,
                              eventName: ev.name || '',
                            });
                          }}
                          className="inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-[#F5EEDB] hover:bg-[#EDE1C2] text-[#8F6E3B] border border-[#DFCDB0] cursor-pointer transition-colors"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Open on Left</span>
                        </button>
                        {templateKey !== 'template-05' && evList.length > 1 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveEvent(idx);
                            }}
                            className="text-red-500 hover:text-red-700 p-1 rounded cursor-pointer"
                            title="Remove function"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#49341F] mb-0.5">
                        Function Name
                      </label>
                      <input
                        type="text"
                        value={ev.name || ''}
                        onChange={(e) =>
                          handleEventChange(idx, 'name', e.target.value)
                        }
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:border-[#A77B35]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#8F6E3B] mb-0.5 flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-[#A77B35]" />
                          <span>Date</span>
                        </label>
                        <input
                          type="text"
                          value={ev.date || ev.when || ''}
                          onChange={(e) =>
                            handleEventChange(idx, 'date', e.target.value)
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:border-[#A77B35]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#8F6E3B] mb-0.5 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-[#A77B35]" />
                          <span>Time</span>
                        </label>
                        <input
                          type="text"
                          value={ev.time || ''}
                          onChange={(e) =>
                            handleEventChange(idx, 'time', e.target.value)
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:border-[#A77B35]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#49341F] mb-0.5 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#A77B35]" />
                        <span>Venue Location</span>
                      </label>
                      <input
                        type="text"
                        value={ev.venue || ev.where || ''}
                        onChange={(e) =>
                          handleEventChange(idx, 'venue', e.target.value)
                        }
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:border-[#A77B35]"
                      />
                    </div>

                    {templateKey === 'template-05' && (
                      <div>
                        <label className="block text-[11px] font-medium text-[#49341F] mb-0.5">
                          Ceremony Note
                        </label>
                        <textarea
                          rows={2}
                          value={ev.description || ''}
                          onChange={(e) =>
                            handleEventChange(idx, 'description', e.target.value)
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:border-[#A77B35]"
                        />
                      </div>
                    )}
                  </div>
                ))}

                {templateKey !== 'template-05' && (
                  <button
                    type="button"
                    onClick={handleAddEvent}
                    className="w-full py-2.5 px-3 border border-dashed border-[#A77B35] rounded-xl text-xs font-semibold text-[#8F6E3B] hover:bg-[#F5EEDB]/60 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Celebration Function</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Valentine Love Story Text */}
          {templateKey === 'valentine' && (
            <div className="pt-3 border-t border-[#EFE7D5] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[#8F6E3B] uppercase tracking-wider flex items-center gap-1.5">
                  <Heart className="w-3.5 h-3.5 text-[#A77B35]" />
                  <span>Love Story Chapters</span>
                </span>
              </div>
              {storyList.map((st: any, idx: number) => (
                <div
                  key={idx}
                  onFocusCapture={() =>
                    focusPreviewSection('story', { itemIndex: idx })
                  }
                  className="p-3 bg-[#FAF7F0] border border-[#E4D8BA] rounded-xl space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-serif font-bold text-[#2C2114]">
                      Chapter {idx + 1}: {st.title}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        focusPreviewSection('story', { itemIndex: idx })
                      }
                      className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F5EEDB] text-[#8F6E3B] border border-[#DFCDB0] cursor-pointer"
                    >
                      <Eye className="w-3 h-3" />
                      <span>Open on Left</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={st.title || ''}
                      onChange={(e) =>
                        handleStoryChange(idx, 'title', e.target.value)
                      }
                      placeholder="Chapter Title"
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none"
                    />
                    <input
                      type="text"
                      value={st.date || ''}
                      onChange={(e) =>
                        handleStoryChange(idx, 'date', e.target.value)
                      }
                      placeholder="Milestone Date"
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={st.description || ''}
                    onChange={(e) =>
                      handleStoryChange(idx, 'description', e.target.value)
                    }
                    placeholder="Memory note..."
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none"
                  />
                </div>
              ))}
            </div>
          )}

          {/* Birthday Memory Captions */}
          {templateKey === 'birthday' && (
            <div className="pt-3 border-t border-[#EFE7D5] space-y-2.5">
              <span className="text-[11px] font-semibold text-[#8F6E3B] uppercase tracking-wider block">
                Polaroid Memory Dates &amp; Notes
              </span>
              {memList.map((mem: any, idx: number) => (
                <div
                  key={idx}
                  onFocusCapture={() =>
                    focusPreviewSection('memory', { itemIndex: idx })
                  }
                  className="p-3 bg-[#FAF7F0] border border-[#E4D8BA] rounded-xl space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-serif font-bold text-[#2C2114]">
                      Memory {idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        focusPreviewSection('memory', { itemIndex: idx })
                      }
                      className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F5EEDB] text-[#8F6E3B] border border-[#DFCDB0] cursor-pointer"
                    >
                      <Eye className="w-3 h-3" />
                      <span>Preview</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={mem.date || ''}
                      onChange={(e) =>
                        handleMemoryChange(idx, 'date', e.target.value)
                      }
                      placeholder="Date / Season"
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none"
                    />
                    <input
                      type="text"
                      value={mem.caption || ''}
                      onChange={(e) =>
                        handleMemoryChange(idx, 'caption', e.target.value)
                      }
                      placeholder="Polaroid Caption"
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </AccordionStep>

      {/* ========================================================== */}
      {/* STEP 3: FAMILY NAMES (Only when relevant for template)     */}
      {/* ========================================================== */}
      {hasFamilyStep && (
        <AccordionStep
          stepNumber={stepNum.family}
          title={isWedding ? 'Family names' : 'Host details'}
          subtitle={
            isWedding
              ? "Parents & blessing hosts"
              : 'Who is hosting this celebration'
          }
          isOpen={openStep === 'family'}
          onToggle={() => toggle('family', 'family')}
        >
          <div
            id="studio-slot-family"
            onFocusCapture={() => focusPreviewSection('family')}
            className={`space-y-3 ${hlClass('studio-slot-family')}`}
          >
            {isWedding ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#49341F] mb-1">
                      {templateKey === 'template-07' ? "First Person's Parents (Bride)" : "Groom's Parents"}
                    </label>
                    {templateKey === 'template-07' ? (
                      <textarea
                        rows={2}
                        value={fields.brideParents ?? ''}
                        onChange={(e) =>
                          handleFieldChange('brideParents', e.target.value)
                        }
                        placeholder={"DAUGHTER OF MR. & MRS.\nMALIK ARSHAD NASEEM"}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                      />
                    ) : (
                      <input
                        type="text"
                        value={fields.groomParents || ''}
                        onChange={(e) =>
                          handleFieldChange('groomParents', e.target.value)
                        }
                        placeholder="Son of Smt. & Shri..."
                        className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                      />
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#49341F] mb-1">
                      {templateKey === 'template-07' ? "Second Person's Parents (Groom)" : "Bride's Parents"}
                    </label>
                    {templateKey === 'template-07' ? (
                      <textarea
                        rows={2}
                        value={fields.groomParents ?? ''}
                        onChange={(e) =>
                          handleFieldChange('groomParents', e.target.value)
                        }
                        placeholder={"SON OF MR. & MRS.\nMALIK SUHAIL YAWAR"}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                      />
                    ) : (
                      <input
                        type="text"
                        value={fields.brideParents || ''}
                        onChange={(e) =>
                          handleFieldChange('brideParents', e.target.value)
                        }
                        placeholder="Daughter of Smt. & Shri..."
                        className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                      />
                    )}
                  </div>
                </div>

                {templateKey === 'template-09' && (
            <div className="space-y-3">
              <div onFocusCapture={() => focusPreviewSection('hero')}>
                <label className="block text-xs font-semibold text-[#49341F] mb-1">
                  Slide 1 Top Line (Eyebrow)
                </label>
                <input
                  type="text"
                  value={fields.eyebrow ?? 'TOGETHER WITH THEIR FAMILIES'}
                  onChange={(e) => handleFieldChange('eyebrow', e.target.value)}
                  placeholder="TOGETHER WITH THEIR FAMILIES"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                />
              </div>

              <div onFocusCapture={() => focusPreviewSection('hero')}>
                <label className="block text-xs font-semibold text-[#49341F] mb-1">
                  Slide 1 Invitation Line
                </label>
                <textarea
                  rows={2}
                  value={fields.requestLine ?? 'INVITE YOU\nTO THEIR WEDDING CELEBRATION'}
                  onChange={(e) => handleFieldChange('requestLine', e.target.value)}
                  placeholder={'INVITE YOU\nTO THEIR WEDDING CELEBRATION'}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div onFocusCapture={() => focusPreviewSection('program')}>
                  <label className="block text-xs font-semibold text-[#49341F] mb-1">
                    Slide 2 Heading (Program)
                  </label>
                  <input
                    type="text"
                    value={fields.eventsHeading ?? 'PROGRAM'}
                    onChange={(e) => handleFieldChange('eventsHeading', e.target.value)}
                    placeholder="PROGRAM"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                  />
                </div>
                <div onFocusCapture={() => focusPreviewSection('details')}>
                  <label className="block text-xs font-semibold text-[#49341F] mb-1">
                    Slide 3 Heading (Details)
                  </label>
                  <input
                    type="text"
                    value={fields.detailsHeading ?? 'DETAILS'}
                    onChange={(e) => handleFieldChange('detailsHeading', e.target.value)}
                    placeholder="DETAILS"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                  />
                </div>
              </div>

              {/* 3 Editable Details Sections for Slide 3 ("The DETAILS") */}
              <div
                className="p-3 bg-[#FAF7F0] border border-[#E4D8BA] rounded-xl space-y-3"
                onFocusCapture={() => focusPreviewSection('details')}
              >
                <span className="text-[11px] font-semibold text-[#8F6E3B] uppercase tracking-wider block">
                  Slide 3 — Guest Details Sections
                </span>

                <div className="space-y-1.5">
                  <input
                    type="text"
                    value={fields.detail1Title ?? 'DRESS CODE'}
                    onChange={(e) => handleFieldChange('detail1Title', e.target.value)}
                    placeholder="Section 1 Title (e.g. DRESS CODE)"
                    className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:border-[#A77B35]"
                  />
                  <textarea
                    rows={2}
                    value={fields.detail1Body ?? ''}
                    onChange={(e) => handleFieldChange('detail1Body', e.target.value)}
                    placeholder="Semi-formal and elegant. Feel free to add a touch of pastel..."
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:border-[#A77B35]"
                  />
                </div>

                <div className="space-y-1.5">
                  <input
                    type="text"
                    value={fields.detail2Title ?? 'TRANSPORTATION'}
                    onChange={(e) => handleFieldChange('detail2Title', e.target.value)}
                    placeholder="Section 2 Title (e.g. TRANSPORTATION)"
                    className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:border-[#A77B35]"
                  />
                  <textarea
                    rows={2}
                    value={fields.detail2Body ?? ''}
                    onChange={(e) => handleFieldChange('detail2Body', e.target.value)}
                    placeholder="Shuttles will be available to transport guests..."
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:border-[#A77B35]"
                  />
                </div>

                <div className="space-y-1.5">
                  <input
                    type="text"
                    value={fields.detail3Title ?? 'ACCOMMODATION'}
                    onChange={(e) => handleFieldChange('detail3Title', e.target.value)}
                    placeholder="Section 3 Title (e.g. ACCOMMODATION)"
                    className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:border-[#A77B35]"
                  />
                  <textarea
                    rows={3}
                    value={fields.detail3Body ?? ''}
                    onChange={(e) => handleFieldChange('detail3Body', e.target.value)}
                    placeholder="We have reserved rooms for you at..."
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:border-[#A77B35]"
                  />
                </div>
              </div>
            </div>
          )}

          {templateKey !== 'template-07' && templateKey !== 'template-09' && templateKey !== 'template-10' && (
                  <div
                    onFocusCapture={
                      templateKey === 'template-06'
                        ? () => focusPreviewSection('family-hosts')
                        : undefined
                    }
                  >
                    <label className="block text-xs font-semibold text-[#49341F] mb-1 flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-[#A77B35]" />
                      <span>Hosts / Family Blessings Line</span>
                    </label>
                    <input
                      type="text"
                      value={fields.host || ''}
                      onChange={(e) => handleFieldChange('host', e.target.value)}
                      placeholder="e.g. With love, the Kapoor & Mehta Families"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                    />
                  </div>
                )}

                {(templateKey === 'template-06' || templateKey === 'template-08' || templateKey === 'template-11') && (
                  <div className="space-y-3 pt-1">
                    <div onFocusCapture={() => focusPreviewSection(templateKey === 'template-11' ? 'family' : 'family-elders')}>
                      <label className="block text-xs font-semibold text-[#49341F] mb-1">
                        Grandparents / Elders Blessing
                      </label>
                      <input
                        type="text"
                        value={fields.eldersBlessing || ''}
                        onChange={(e) =>
                          handleFieldChange('eldersBlessing', e.target.value)
                        }
                        placeholder="e.g. Smt. Kamla Devi & Shri Mohan Lal Singhania"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                      />
                    </div>
                    <div
                      className={templateKey === 'template-11' ? 'grid grid-cols-1 gap-3' : 'grid grid-cols-1 sm:grid-cols-2 gap-3'}
                      onFocusCapture={() => focusPreviewSection(templateKey === 'template-11' ? 'family' : 'family-hosts')}
                    >
                      {templateKey !== 'template-11' && (
                        <div>
                          <label className="block text-xs font-semibold text-[#49341F] mb-1">
                            In Loving Memory Of (Optional)
                          </label>
                          <input
                            type="text"
                            value={fields.lovingMemory || ''}
                            onChange={(e) =>
                              handleFieldChange('lovingMemory', e.target.value)
                            }
                            placeholder="e.g. Late Shri Hari Narayan Kapoor"
                            className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                          />
                        </div>
                      )}
                      <div>
                        <label className="block text-xs font-semibold text-[#49341F] mb-1">
                          From the Little Ones (Optional)
                        </label>
                        <input
                          type="text"
                          value={fields.littleOnes || ''}
                          onChange={(e) =>
                            handleFieldChange('littleOnes', e.target.value)
                          }
                          placeholder="e.g. The little ones say: you must come to the wedding!"
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {templateKey === 'template-05' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-xs font-semibold text-[#49341F] mb-1">
                        Tamil Blessing Header
                      </label>
                      <input
                        type="text"
                        value={fields.tamilBlessing || 'ஸ்ரீ கணேசாய நமஹ'}
                        onChange={(e) =>
                          handleFieldChange('tamilBlessing', e.target.value)
                        }
                        className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#49341F] mb-1">
                        Tamil Tagline
                      </label>
                      <input
                        type="text"
                        value={fields.tamilTagline || 'இரு இதயங்கள், ஒரு பயணம்'}
                        onChange={(e) =>
                          handleFieldChange('tamilTagline', e.target.value)
                        }
                        className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                      />
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-[#49341F] mb-1">
                  Hosted / Planned By
                </label>
                <input
                  type="text"
                  value={fields.host || ''}
                  onChange={(e) => handleFieldChange('host', e.target.value)}
                  placeholder="e.g. Hosted with love by family & friends"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                />
              </div>
            )}
          </div>
        </AccordionStep>
      )}

      {/* ========================================================== */}
      {/* STEP 4: YOUR PHOTOS (ONLY IF TEMPLATE HAS REAL IMAGE SLOTS)*/}
      {/* ========================================================== */}
      {hasPhotoStep && (
        <AccordionStep
          stepNumber={stepNum.photos}
          title={
            photoConfig.hasVideoSlots
              ? 'Your videos & clips'
              : photoConfig.hasSceneImages
                ? 'Scene images (All 9)'
                : 'Your photos'
          }
          subtitle={
            photoConfig.eventPhotoMode === 'template-02'
              ? 'Optional ceremony arch frames'
              : photoConfig.heroHint || 'Personalize template photos'
          }
          badge={
            photoConfig.hasVideoSlots
              ? `${photoConfig.totalSlots} Videos`
              : photoConfig.hasSceneImages
                ? `${evList.length + 3} Scenes`
                : `${photoConfig.totalSlots} ${photoConfig.totalSlots === 1 ? 'Photo' : 'Photos'}`
          }
          isOpen={openStep === 'photos'}
          onToggle={() =>
            toggle(
              'photos',
              photoConfig.hasVideoSlots
                ? 'hero'
                : photoConfig.hasSceneImages
                  ? 'sceneImg1'
                  : photoConfig.hasHeroPhoto || photoConfig.hasCouplePortraits
                    ? 'photo'
                    : templateKey === 'valentine'
                      ? 'story'
                      : 'event'
            )
          }
        >
          <div id="studio-slot-photos" className={`space-y-4 ${hlClass('studio-slot-photos')}`}>
            {photoUploadSuccess && (
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-medium flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>{photoUploadSuccess}</span>
              </div>
            )}
            {photoUploadError && (
              <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-[11px] font-medium flex items-center gap-2">
                <AlertCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                <span>{photoUploadError}</span>
              </div>
            )}

            {/* Gallery Photo Slots for template-12 (5), template-13 (6), template-14 (4), template-15 (6), template-16 (6) */}
            {(templateKey === 'template-12' || templateKey === 'template-13' || templateKey === 'template-14' || templateKey === 'template-15' || templateKey === 'template-16') && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {Array.from({ length: photoConfig.galleryCount }, (_, idx) => {
                  const num = idx + 1;
                  const key = `photo${num}` as keyof typeof fields;
                  const currentVal = (fields[key] as string) || '';
                  return (
                    <div
                      key={key}
                      className="p-3 rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#49341F]">
                          Photo {num}
                        </span>
                        {currentVal && (
                          <button
                            type="button"
                            onClick={() => handleFieldChange(key, '')}
                            className="text-[10px] text-red-600 hover:underline"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                      {currentVal && (
                        <img
                          src={currentVal}
                          alt={`Photo ${num}`}
                          className="w-full h-24 object-cover rounded-lg border border-[#E7D8BE]"
                        />
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = () => {
                            if (typeof reader.result === 'string') {
                              handleFieldChange(key, reader.result);
                            }
                          };
                          reader.readAsDataURL(file);
                        }}
                        className="block w-full text-[11px] text-[#6B533E] file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[11px] file:font-semibold file:bg-[#EFE4D1] file:text-[#49341F] hover:file:bg-[#E5D5BA]"
                      />
                    </div>
                  );
                })}
              </div>
            )}

            {/* Replaceable All 9+ Scene Background Images (template-10) */}
            {photoConfig.hasSceneImages && templateKey === 'template-10' && (() => {
              const eventFallbacks = [
                '/storybook-lotus-assets/03-haldi.jpg',
                '/storybook-lotus-assets/04-mehndi.jpg',
                '/storybook-lotus-assets/05-sangeet.jpg',
                '/storybook-lotus-assets/06-baraat.jpg',
                '/storybook-lotus-assets/07-wedding.jpg',
                '/storybook-lotus-assets/08-reception.jpg',
              ];
              const staticSlots = [
                {
                  kind: 'static' as const,
                  key: 'sceneImg1' as const,
                  num: 1,
                  title: 'Opening Temple Doors (Ganesh)',
                  hint: 'Revealed when the 3D wooden temple doors open',
                  defaultSrc: '/storybook-lotus-assets/01-ganesh.jpg',
                  focus: 'sceneImg1',
                },
                {
                  kind: 'static' as const,
                  key: 'sceneImg2' as const,
                  num: 2,
                  title: 'Couple on Glowing Lotus',
                  hint: 'Background behind Bride & Groom names and parents',
                  defaultSrc: '/storybook-lotus-assets/02-couple.jpg',
                  focus: 'sceneImg2',
                },
              ];
              const closingSlot = {
                kind: 'static' as const,
                key: 'sceneImg9' as const,
                num: evList.length + 3,
                title: 'Final Closing Scene (Blessings)',
                hint: 'Grand finale behind couple names & blessing',
                defaultSrc: '/storybook-lotus-assets/09-final.jpg',
                focus: 'sceneImg9',
              };

              const renderStaticSceneCard = (slot: typeof staticSlots[number] | typeof closingSlot) => {
                const rawVal = String((fields as any)[slot.key] || '').trim();
                const isCustom = Boolean(rawVal && rawVal !== slot.defaultSrc);
                const effectiveSrc = rawVal || slot.defaultSrc;
                const isUploading = Boolean(genericUploadProgress[slot.key]);

                return (
                  <div
                    key={slot.key}
                    id={`studio-slot-${slot.key}`}
                    onClick={() => focusPreviewSection(slot.focus)}
                    className={`p-3 bg-[#FAF7F0] border border-[#E4D8BA] rounded-xl space-y-2.5 cursor-pointer ${hlClass(`studio-slot-${slot.key}`)}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-[#49341F] flex items-center gap-1.5">
                          <Camera className="w-3.5 h-3.5 text-[#A77B35] shrink-0" />
                          <span className="truncate">Scene {slot.num}: {slot.title}</span>
                        </span>
                        <p className="text-[10.5px] text-[#7A634E] mt-0.5">{slot.hint}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            focusPreviewSection(slot.focus);
                          }}
                          className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F5EEDB] hover:bg-[#EDE1C2] text-[#8F6E3B] border border-[#DFCDB0] cursor-pointer"
                        >
                          <Eye className="w-3 h-3" />
                          <span>View</span>
                        </button>
                        {isCustom && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleFieldChange(slot.key, slot.defaultSrc);
                            }}
                            className="text-[10.5px] font-semibold text-red-700 hover:underline flex items-center gap-0.5 cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Default</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="w-14 h-24 rounded-lg overflow-hidden border border-[#DFCEAF] bg-[#120b08] shrink-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={effectiveSrc}
                          alt={slot.title}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="flex-1 min-w-0 space-y-2">
                        <label
                          onClick={(e) => e.stopPropagation()}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#8F6E3B] hover:bg-[#7A5722] text-white text-[11px] font-semibold cursor-pointer transition-colors shadow-xs"
                        >
                          {isUploading ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Uploading...</span>
                            </>
                          ) : (
                            <>
                              <Upload className="w-3.5 h-3.5" />
                              <span>{isCustom ? 'Replace Scene Photo' : 'Upload Scene Photo'}</span>
                            </>
                          )}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            disabled={isUploading}
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) handleGenericImageUpload(slot.key, f);
                              e.target.value = '';
                            }}
                            className="hidden"
                          />
                        </label>

                        <input
                          type="url"
                          value={isCustom && !rawVal.startsWith('data:') && !rawVal.startsWith('blob:') ? rawVal : ''}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => {
                            handleFieldChange(slot.key, e.target.value || slot.defaultSrc);
                            focusPreviewSection(slot.focus);
                          }}
                          placeholder="Or paste image URL (9:16 portrait recommended)..."
                          className="w-full px-2.5 py-1.5 text-[11px] rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:border-[#A77B35]"
                        />
                      </div>
                    </div>
                  </div>
                );
              };

              return (
                <div className="space-y-3">
                  <div className="p-2.5 rounded-xl bg-[#F5EEDB]/60 border border-[#DFCDB0] text-[11px] text-[#5C4523] leading-relaxed">
                    Every single scene background in this animated story is <strong>100% replaceable</strong>. Upload your own vertical 9:16 couple or venue photos, or keep any default royal artwork.
                  </div>

                  {staticSlots.map((slot) => renderStaticSceneCard(slot))}

                  {evList.map((ev: any, idx: number) => {
                    const defaultSrc = eventFallbacks[idx % eventFallbacks.length];
                    const rawVal = String(ev?.photo || (fields as any)[`evPhoto${idx + 1}`] || '').trim();
                    const isCustom = Boolean(rawVal && rawVal !== defaultSrc);
                    const effectiveSrc = rawVal || defaultSrc;
                    const busy = Boolean(genericUploadProgress[`event_${idx}`]);

                    return (
                      <div
                        key={`scene-ev-${idx}`}
                        id={`studio-slot-event-${idx}`}
                        onClick={() =>
                          focusPreviewSection('event', {
                            eventIndex: idx,
                            eventName: ev.name || '',
                          })
                        }
                        className={`p-3 bg-[#FAF7F0] border border-[#E4D8BA] rounded-xl space-y-2.5 cursor-pointer ${hlClass(`studio-slot-event-${idx}`)}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <span className="text-xs font-bold text-[#49341F] flex items-center gap-1.5">
                              <Camera className="w-3.5 h-3.5 text-[#A77B35] shrink-0" />
                              <span className="truncate">
                                Scene {idx + 3}: {ev.name || `Ceremony ${idx + 1}`}
                              </span>
                            </span>
                            <p className="text-[10.5px] text-[#7A634E] mt-0.5 truncate">
                              {[ev.date, ev.time, ev.venue].filter(Boolean).join(' · ') || 'Ceremony scene backdrop'}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                focusPreviewSection('event', {
                                  eventIndex: idx,
                                  eventName: ev.name || '',
                                });
                              }}
                              className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F5EEDB] hover:bg-[#EDE1C2] text-[#8F6E3B] border border-[#DFCDB0] cursor-pointer"
                            >
                              <Eye className="w-3 h-3" />
                              <span>View</span>
                            </button>
                            {isCustom && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleEventChange(idx, 'photo', defaultSrc);
                                  handleFieldChange(`evPhoto${idx + 1}` as any, defaultSrc);
                                }}
                                className="text-[10.5px] font-semibold text-red-700 hover:underline flex items-center gap-0.5 cursor-pointer"
                              >
                                <RotateCcw className="w-3 h-3" />
                                <span>Default</span>
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="w-14 h-24 rounded-lg overflow-hidden border border-[#DFCEAF] bg-[#120b08] shrink-0">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={effectiveSrc}
                              alt={ev.name || `Ceremony ${idx + 1}`}
                              className="w-full h-full object-cover"
                            />
                          </div>

                          <div className="flex-1 min-w-0 space-y-2">
                            <label
                              onClick={(e) => e.stopPropagation()}
                              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#8F6E3B] hover:bg-[#7A5722] text-white text-[11px] font-semibold cursor-pointer transition-colors shadow-xs"
                            >
                              {busy ? (
                                <>
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  <span>Uploading...</span>
                                </>
                              ) : (
                                <>
                                  <Upload className="w-3.5 h-3.5" />
                                  <span>{isCustom ? 'Replace Ceremony Photo' : 'Upload Ceremony Photo'}</span>
                                </>
                              )}
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                disabled={busy}
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) {
                                    handleGenericImageUpload(`evPhoto${idx + 1}`, f, idx, 'event');
                                  }
                                  e.target.value = '';
                                }}
                                className="hidden"
                              />
                            </label>

                            <input
                              type="url"
                              value={isCustom && !rawVal.startsWith('data:') && !rawVal.startsWith('blob:') ? rawVal : ''}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => {
                                const val = e.target.value || defaultSrc;
                                handleEventChange(idx, 'photo', val);
                                handleFieldChange(`evPhoto${idx + 1}` as any, val);
                                focusPreviewSection('event', {
                                  eventIndex: idx,
                                  eventName: ev.name || '',
                                });
                              }}
                              placeholder="Or paste image URL..."
                              className="w-full px-2.5 py-1.5 text-[11px] rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:border-[#A77B35]"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {renderStaticSceneCard(closingSlot)}
                </div>
              );
            })()}

            {/* Replaceable Background Videos / Photos (template-09) */}
            {photoConfig.hasVideoSlots && (
              <div className="space-y-3">
                <div className="p-2.5 rounded-xl bg-[#F5EEDB]/60 border border-[#DFCDB0] text-[11px] text-[#5C4523] leading-relaxed">
                  Upload your own vertical wedding videos (<strong>MP4, MOV, WebM</strong> up to 40 MB) or couple photos to replace any scene live. Leave default to keep our sunset beach cinema clips.
                </div>

                {(
                  [
                    {
                      key: 'heroVideoUrl' as const,
                      title: '1. Main Invitation Video',
                      hint: 'Plays behind Couple Names & Date on Slide 1',
                      defaultVideo: '/editorial-video-assets/hero-sunset.mp4',
                      poster: '/editorial-video-assets/sunset-hero.webp',
                      focus: 'hero',
                    },
                    {
                      key: 'programVideoUrl' as const,
                      title: '2. Program & Details Video',
                      hint: 'Softly plays behind The Program & The Details slides',
                      defaultVideo: '/editorial-video-assets/program-sunset.mp4',
                      poster: '/editorial-video-assets/sunset-program.webp',
                      focus: 'program',
                    },
                    {
                      key: 'closingVideoUrl' as const,
                      title: '3. Save the Date Closing Video',
                      hint: 'Plays behind the final 07·22 / 2026 Save the Date slide',
                      defaultVideo: '/editorial-video-assets/closing-sunset.mp4',
                      poster: '/editorial-video-assets/sunset-closing.webp',
                      focus: 'closing',
                    },
                  ] as const
                ).map((slot) => {
                  const currentVal = String((fields as any)[slot.key] || '').trim();
                  const effectiveSrc = currentVal || slot.defaultVideo;
                  const isCustom = Boolean(currentVal);
                  const isImg =
                    isCustom &&
                    (currentVal.startsWith('data:image/') ||
                      /\.(jpg|jpeg|png|webp|avif)(\?|#|$)/i.test(currentVal) ||
                      currentVal.includes('#image'));
                  const isUploading = Boolean(genericUploadProgress[slot.key]);

                  return (
                    <div
                      key={slot.key}
                      id={`studio-slot-${slot.key}`}
                      onClick={() => focusPreviewSection(slot.focus)}
                      className={`p-3 bg-[#FAF7F0] border border-[#E4D8BA] rounded-xl space-y-2.5 ${hlClass(`studio-slot-${slot.key}`)}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-[#49341F] flex items-center gap-1.5">
                            <Video className="w-3.5 h-3.5 text-[#A77B35] shrink-0" />
                            <span className="truncate">{slot.title}</span>
                          </span>
                          <p className="text-[10.5px] text-[#7A634E] mt-0.5">{slot.hint}</p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              focusPreviewSection(slot.focus);
                            }}
                            className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F5EEDB] hover:bg-[#EDE1C2] text-[#8F6E3B] border border-[#DFCDB0] cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            <span>View</span>
                          </button>
                          {isCustom && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleFieldChange(slot.key, '');
                              }}
                              className="text-[10.5px] font-semibold text-red-700 hover:underline flex items-center gap-0.5 cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Default</span>
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="w-16 h-24 rounded-lg overflow-hidden border border-[#DFCEAF] bg-[#181615] shrink-0 relative">
                          {isImg ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={effectiveSrc}
                              alt={slot.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <video
                              key={effectiveSrc}
                              src={effectiveSrc}
                              poster={slot.poster}
                              autoPlay
                              muted
                              loop
                              playsInline
                              className="w-full h-full object-cover"
                            />
                          )}
                          <span className="absolute bottom-1 left-1 px-1 py-0.5 rounded bg-black/65 text-[8px] font-bold uppercase tracking-wider text-white">
                            {isImg ? 'Photo' : 'Video'}
                          </span>
                        </div>

                        <div className="flex-1 min-w-0 space-y-2">
                          <label className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#8F6E3B] hover:bg-[#7A5722] text-white text-[11px] font-semibold cursor-pointer transition-colors shadow-xs">
                            {isUploading ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                <span>Uploading...</span>
                              </>
                            ) : (
                              <>
                                <Upload className="w-3.5 h-3.5" />
                                <span>{isCustom ? 'Replace Video or Photo' : 'Upload Video or Photo'}</span>
                              </>
                            )}
                            <input
                              type="file"
                              accept="video/mp4,video/webm,video/quicktime,.mp4,.mov,.webm,.m4v,image/*"
                              disabled={isUploading}
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f && handleVideoOrPhotoUpload) {
                                  handleVideoOrPhotoUpload(slot.key, f);
                                }
                                e.target.value = '';
                              }}
                              className="hidden"
                            />
                          </label>

                          <input
                            type="url"
                            value={currentVal.startsWith('blob:') ? '' : currentVal}
                            onChange={(e) => {
                              handleFieldChange(slot.key, e.target.value);
                              focusPreviewSection(slot.focus);
                            }}
                            placeholder="Or paste direct .mp4 / image URL..."
                            className="w-full px-2.5 py-1.5 text-[11px] rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:border-[#A77B35]"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Replaceable Groom & Bride Portraits (template-06) */}
            {photoConfig.hasCouplePortraits && (
              <div className="space-y-3">
                <div className="p-2.5 rounded-xl bg-[#F5EEDB]/60 border border-[#DFCDB0] text-[11px] text-[#5C4523] leading-relaxed">
                  Leave empty to keep the hand-painted watercolor Groom &amp; Bride illustrations across every ceremony, or upload your own portraits to replace them live.
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      key: 'groomPhotoUrl',
                      posXKey: 'groomPhotoPositionX',
                      posYKey: 'groomPhotoPositionY',
                      scaleKey: 'groomPhotoScale',
                      title: `${firstVal || 'Groom'} Portrait`,
                      fallback: '/lakeside-palace-assets/webp/characters/groom-ivory-sherwani.webp',
                    },
                    {
                      key: 'bridePhotoUrl',
                      posXKey: 'bridePhotoPositionX',
                      posYKey: 'bridePhotoPositionY',
                      scaleKey: 'bridePhotoScale',
                      title: `${secondVal || 'Bride'} Portrait`,
                      fallback: '/lakeside-palace-assets/webp/characters/bride-blush-lehenga.webp',
                    },
                  ].map((item) => {
                    const currentUrl = String((fields as any)[item.key] || '');
                    const posX = Number((fields as any)[item.posXKey] ?? 50);
                    const posY = Number((fields as any)[item.posYKey] ?? 25);
                    const scale = Number((fields as any)[item.scaleKey] ?? 1);
                    return (
                      <div
                        key={item.key}
                        id={`studio-slot-${item.key}`}
                        onClick={() => focusPreviewSection('photo', { eventName: item.key })}
                        className={`p-3 bg-[#FAF7F0] border border-[#E4D8BA] rounded-xl space-y-2.5 ${hlClass(`studio-slot-${item.key}`)}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#49341F] flex items-center gap-1.5">
                            <Camera className="w-3.5 h-3.5 text-[#A77B35]" />
                            <span className="truncate">{item.title}</span>
                          </span>
                          {currentUrl ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleFieldChange(item.key as any, '');
                              }}
                              className="text-[10.5px] font-semibold text-red-700 hover:underline flex items-center gap-0.5 cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Use Art</span>
                            </button>
                          ) : null}
                        </div>

                        <div className="w-full h-36 rounded-xl overflow-hidden border border-[#DFCEAF] bg-[#EFE7D5]/45 flex items-center justify-center">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={currentUrl || item.fallback}
                            alt={item.title}
                            className={currentUrl ? 'w-full h-full object-cover' : 'h-full w-auto object-contain'}
                            style={
                              currentUrl
                                ? {
                                  objectPosition: `${posX}% ${posY}%`,
                                  transform: `scale(${scale})`,
                                }
                                : undefined
                            }
                          />
                        </div>

                        <label className="cursor-pointer w-full text-[11.5px] font-semibold px-3 py-2 bg-[#A77B35] hover:bg-[#8F6E3B] text-white rounded-lg flex items-center justify-center gap-1.5 transition-all">
                          {genericUploadProgress[item.key] ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Uploading...</span>
                            </>
                          ) : (
                            <>
                              <Upload className="w-3.5 h-3.5" />
                              <span>{currentUrl ? 'Replace Photo' : 'Upload Photo'}</span>
                            </>
                          )}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            disabled={genericUploadProgress[item.key]}
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) handleGenericImageUpload(item.key, f);
                            }}
                            className="hidden"
                          />
                        </label>

                        {currentUrl ? (
                          <div className="pt-1.5 border-t border-[#E4D8BA] space-y-2">
                            <div>
                              <div className="flex justify-between text-[10.5px] text-[#5C4523] mb-0.5">
                                <span>Horizontal Focus</span>
                                <span className="font-mono">{posX}%</span>
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={100}
                                step={1}
                                value={posX}
                                onChange={(e) => handleFieldChange(item.posXKey as any, Number(e.target.value))}
                                className="w-full accent-[#A77B35] cursor-pointer"
                              />
                            </div>
                            <div>
                              <div className="flex justify-between text-[10.5px] text-[#5C4523] mb-0.5">
                                <span>Vertical Focus</span>
                                <span className="font-mono">{posY}%</span>
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={100}
                                step={1}
                                value={posY}
                                onChange={(e) => handleFieldChange(item.posYKey as any, Number(e.target.value))}
                                className="w-full accent-[#A77B35] cursor-pointer"
                              />
                            </div>
                            <div>
                              <div className="flex justify-between text-[10.5px] text-[#5C4523] mb-0.5">
                                <span>Zoom</span>
                                <span className="font-mono">{Math.round(scale * 100)}%</span>
                              </div>
                              <input
                                type="range"
                                min={0.8}
                                max={1.6}
                                step={0.05}
                                value={scale}
                                onChange={(e) => handleFieldChange(item.scaleKey as any, Number(e.target.value))}
                                className="w-full accent-[#A77B35] cursor-pointer"
                              />
                            </div>
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Main Hero Portrait & Framing Studio */}
            {photoConfig.hasHeroPhoto && (
              <div
                id="photo-framing-studio"
                onFocusCapture={() => focusPreviewSection('photo')}
                className={`p-3.5 bg-[#FAF7F0] border border-[#E4D8BA] rounded-xl space-y-3 ${hlClass('studio-slot-photo')}`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-serif font-bold text-[#2C2114] flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-[#A77B35]" />
                    <span>{photoConfig.heroLabel}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => focusPreviewSection('photo')}
                    className="inline-flex items-center gap-1 text-[10px] text-[#8F6E3B] hover:bg-[#EDE1C2] font-semibold bg-[#F5EEDB] border border-[#DFCDB0] px-2.5 py-0.5 rounded-full cursor-pointer transition-colors"
                  >
                    <Eye className="w-3 h-3" />
                    <span>Open on Left</span>
                  </button>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="relative w-24 h-28 rounded-xl overflow-hidden border-2 border-[#A77B35] bg-black/10 shrink-0 shadow-inner">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getEffectivePhoto()}
                      alt="Framed Photo Preview"
                      className="w-full h-full transition-all duration-150"
                      style={{
                        objectFit: fields.photoFit || 'cover',
                        objectPosition: `${fields.photoPositionX ?? 50}% ${fields.photoPositionY ?? 50
                          }%`,
                        transform: `scale(${fields.photoScale ?? 1})`,
                      }}
                    />
                    <span className="absolute bottom-1 right-1 bg-black/60 text-white text-[9px] px-1 py-0.5 rounded font-mono">
                      Preview
                    </span>
                  </div>

                  <div className="flex-1 space-y-2">
                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      disabled={isUploadingPhoto}
                      className="w-full py-2 px-3 rounded-lg bg-[#A77B35] hover:bg-[#8F6E3B] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer"
                    >
                      {isUploadingPhoto ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Uploading Photo...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload New Photo</span>
                        </>
                      )}
                    </button>

                    <div className="flex items-center gap-1.5 pt-1">
                      <input
                        type="text"
                        value={customPhotoUrlInput}
                        onChange={(e) => setCustomPhotoUrlInput(e.target.value)}
                        placeholder="Or paste photo URL..."
                        className="flex-1 px-2 py-1 text-[11px] rounded border border-[#DFCEAF] bg-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleApplyCustomPhotoUrl}
                        className="px-2.5 py-1 text-[11px] font-semibold bg-[#FAF5EA] hover:bg-[#F2ECE0] text-[#5C4523] border border-[#DFCDB0] rounded transition-colors cursor-pointer"
                      >
                        Apply
                      </button>
                    </div>
                  </div>
                </div>

                {photoConfig.supportsFraming && (
                  <div className="pt-3 border-t border-[#EFE7D5] space-y-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#8F6E3B] mb-1">
                        Frame Fit Style
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => handleFieldChange('photoFit', 'cover')}
                          className={`py-1.5 px-2 text-xs rounded-lg border font-medium transition-all cursor-pointer ${(fields.photoFit || 'cover') === 'cover'
                            ? 'bg-[#8F6E3B] text-white border-[#8F6E3B]'
                            : 'bg-white text-[#49341F] border-[#DFCEAF] hover:bg-[#FAF7F0]'
                            }`}
                        >
                          Fill Frame (Cover)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleFieldChange('photoFit', 'contain')}
                          className={`py-1.5 px-2 text-xs rounded-lg border font-medium transition-all cursor-pointer ${fields.photoFit === 'contain'
                            ? 'bg-[#8F6E3B] text-white border-[#8F6E3B]'
                            : 'bg-white text-[#49341F] border-[#DFCEAF] hover:bg-[#FAF7F0]'
                            }`}
                        >
                          Show Full (No Cut)
                        </button>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-[11px] font-semibold text-[#49341F] mb-1">
                        <span className="flex items-center gap-1">
                          <MoveVertical className="w-3 h-3 text-[#A77B35]" />
                          <span>Vertical Position</span>
                        </span>
                        <span className="font-mono text-[#8F6E3B]">
                          {fields.photoPositionY ?? 50}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={fields.photoPositionY ?? 50}
                        onChange={(e) =>
                          handleFieldChange('photoPositionY', Number(e.target.value))
                        }
                        className="w-full accent-[#A77B35] cursor-pointer"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-[11px] font-semibold text-[#49341F] mb-1">
                        <span className="flex items-center gap-1">
                          <MoveHorizontal className="w-3 h-3 text-[#A77B35]" />
                          <span>Horizontal Position</span>
                        </span>
                        <span className="font-mono text-[#8F6E3B]">
                          {fields.photoPositionX ?? 50}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={fields.photoPositionX ?? 50}
                        onChange={(e) =>
                          handleFieldChange('photoPositionX', Number(e.target.value))
                        }
                        className="w-full accent-[#A77B35] cursor-pointer"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-[11px] font-semibold text-[#49341F] mb-1">
                        <span className="flex items-center gap-1">
                          <ZoomIn className="w-3 h-3 text-[#A77B35]" />
                          <span>Scale &amp; Zoom</span>
                        </span>
                        <span className="font-mono text-[#8F6E3B]">
                          {Math.round((fields.photoScale ?? 1) * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.7}
                        max={1.5}
                        step={0.05}
                        value={fields.photoScale ?? 1}
                        onChange={(e) =>
                          handleFieldChange('photoScale', Number(e.target.value))
                        }
                        className="w-full accent-[#A77B35] cursor-pointer"
                      />
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          handleFieldChange('photoPositionY', 50);
                          handleFieldChange('photoPositionX', 50);
                          handleFieldChange('photoScale', 1);
                          handleFieldChange('photoFit', 'cover');
                        }}
                        className="text-[10.5px] text-[#7A634E] hover:text-[#2C2114] flex items-center gap-1 underline cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Reset to Default Framing</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Date Planner Corner Rose Photo */}
            {photoConfig.hasCornerPhoto && (
              <div
                onFocusCapture={() => focusPreviewSection('hero')}
                className="space-y-1.5"
              >
                <label className="block text-xs font-semibold text-[#8F6E3B]">
                  Floating Corner Photo (Rose / Candle Moment)
                </label>
                {renderItemPhotoUploader({
                  previewSrc:
                    fields.venuePhoto || '/images/date-planner/rose-candle.png',
                  label: 'Change Corner Photo',
                  progressKey: 'venuePhoto',
                  uploadFieldKey: 'venuePhoto',
                  onClear: fields.venuePhoto
                    ? () => handleFieldChange('venuePhoto', '')
                    : undefined,
                })}
              </div>
            )}

            {/* Template 05 Feature Photos (Rings, Mandapam, Closing) */}
            {photoConfig.hasFeaturePhotos && (
              <div className="space-y-2">
                <span className="text-[11px] font-semibold text-[#8F6E3B] uppercase tracking-wider block">
                  Key Feature Photos
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {[
                    {
                      key: 'ringsPhoto',
                      title: 'Ring Ceremony',
                      section: 'ringsPhoto',
                      fallback: '/images/templates/traditional-south-indian/rings.jpg',
                    },
                    {
                      key: 'venuePhoto',
                      title: 'Kalyana Mandapam',
                      section: 'venuePhoto',
                      fallback: '/images/templates/traditional-south-indian/venue.jpg',
                    },
                    {
                      key: 'endPhoto',
                      title: 'Farewell & Blessing',
                      section: 'endPhoto',
                      fallback: '/images/templates/traditional-south-indian/end.jpg',
                    },
                  ].map((item) => (
                    <div
                      key={item.key}
                      id={`studio-slot-feature-${item.key}`}
                      onClick={() => focusPreviewSection(item.section)}
                      className={`p-2.5 bg-[#FAF7F0] border border-[#E4D8BA] rounded-xl space-y-2 cursor-pointer ${hlClass(`studio-slot-feature-${item.key}`)}`}
                    >
                      <span className="text-[11px] font-bold text-[#49341F] block truncate">
                        {item.title}
                      </span>
                      <div className="w-full h-24 rounded-lg overflow-hidden border border-[#DFCEAF] bg-[#EFE7D5]/40">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={(fields as any)[item.key] || item.fallback}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <label className="cursor-pointer text-[11px] font-semibold px-2 py-1.5 bg-[#A77B35] hover:bg-[#8F6E3B] text-white rounded-lg flex items-center justify-center gap-1 transition-all">
                        {genericUploadProgress[item.key] ? (
                          <>
                            <Loader2 className="w-3 h-3 animate-spin" />
                            <span>Uploading...</span>
                          </>
                        ) : (
                          <>
                            <Upload className="w-3 h-3" />
                            <span>Replace</span>
                          </>
                        )}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          disabled={genericUploadProgress[item.key]}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleGenericImageUpload(item.key, f);
                          }}
                          className="hidden"
                        />
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Template-11 Sheesh Mahal Full Photo Studio: 4 Couple Gallery Portraits + Venue + Dress Code + Song Cover */}
            {templateKey === 'template-11' && (
              <div className="space-y-4">
                <div className="p-2.5 rounded-xl bg-[#F5EEDB]/60 border border-[#DFCDB0] text-[11px] text-[#5C4523] leading-relaxed">
                  Replace any portrait, venue art, dress code lookbook, song album cover, or ceremony miniature live — or leave blank to keep the bespoke royal Sheesh Mahal artworks.
                </div>

                {/* A. 4 Mughal-Arched Couple Gallery Photos + Captions ("Us, so far") */}
                <div className="space-y-2.5">
                  <span className="text-[11px] font-semibold text-[#8F6E3B] uppercase tracking-wider block">
                    &ldquo;Us, so far&rdquo; Couple Gallery (4 Portraits &amp; Captions)
                  </span>
                  {[
                    { idx: 0, imgKey: 'galleryImg1', capKey: 'galleryCaption1', fallback: '/sheesh-mahal-assets/couple-1.webp?v=1', capDefault: 'Our first portrait together' },
                    { idx: 1, imgKey: 'galleryImg2', capKey: 'galleryCaption2', fallback: '/sheesh-mahal-assets/couple-2.webp?v=1', capDefault: 'In the garden at home' },
                    { idx: 2, imgKey: 'galleryImg3', capKey: 'galleryCaption3', fallback: '/sheesh-mahal-assets/couple-3.webp?v=1', capDefault: 'By the lake at twilight' },
                    { idx: 3, imgKey: 'galleryImg4', capKey: 'galleryCaption4', fallback: '/sheesh-mahal-assets/couple-4.webp?v=1', capDefault: 'Under the palace lights' },
                  ].map((item) => {
                    const customSrc = String((fields as any)[item.imgKey] || '').trim();
                    return (
                      <div
                        key={item.imgKey}
                        id={`studio-slot-gallery-${item.idx}`}
                        onClick={() => focusPreviewSection('gallery', { itemIndex: item.idx })}
                        className={`p-3 bg-[#FAF7F0] border border-[#E4D8BA] rounded-xl space-y-2 cursor-pointer ${hlClass(`studio-slot-gallery-${item.idx}`)}`}
                      >
                        {renderItemPhotoUploader({
                          previewSrc: customSrc || item.fallback,
                          label: customSrc ? `Replace Portrait ${item.idx + 1}` : `Upload Portrait ${item.idx + 1}`,
                          progressKey: `gallery_${item.idx}`,
                          uploadFieldKey: item.imgKey,
                          index: item.idx,
                          itemType: 'gallery',
                          onClear: customSrc ? () => handleFieldChange(item.imgKey as any, '') : undefined,
                        })}
                        <input
                          type="text"
                          value={(fields as any)[item.capKey] ?? ''}
                          onClick={(e) => e.stopPropagation()}
                          onFocus={() => focusPreviewSection('gallery', { itemIndex: item.idx })}
                          onChange={(e) => handleFieldChange(item.capKey as any, e.target.value)}
                          placeholder={item.capDefault}
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:border-[#A77B35]"
                        />
                      </div>
                    );
                  })}
                </div>

                {/* B. Venue Palace, Dress Code & Song Cover Artworks */}
                <div className="space-y-2.5 pt-2 border-t border-[#EFE7D5]">
                  <span className="text-[11px] font-semibold text-[#8F6E3B] uppercase tracking-wider block">
                    Venue, Dress Code &amp; Song Cover Photos
                  </span>
                  <div className="space-y-2.5">
                    {[
                      {
                        key: 'venuePhoto',
                        title: 'Location Palace / Venue Photo',
                        section: 'venue',
                        fallback: '/sheesh-mahal-assets/venue-pavilion.webp?v=2',
                      },
                      {
                        key: 'dressPhoto',
                        title: 'Dress Code Lookbook Photo',
                        section: 'dress',
                        fallback: '/sheesh-mahal-assets/dress-lineup.webp?v=1',
                      },
                      {
                        key: 'songCoverPhoto',
                        title: 'Our Song — Album Cover Photo',
                        section: 'song',
                        fallback: String((fields as any).galleryImg4 || '/sheesh-mahal-assets/couple-4.webp?v=1'),
                      },
                    ].map((slot) => {
                      const customSrc = String((fields as any)[slot.key] || '').trim();
                      return (
                        <div
                          key={slot.key}
                          id={`studio-slot-${slot.key}`}
                          onClick={() => focusPreviewSection(slot.section)}
                          className={`p-2.5 bg-[#FAF7F0] border border-[#E4D8BA] rounded-xl space-y-1.5 cursor-pointer ${hlClass(`studio-slot-${slot.key}`)}`}
                        >
                          <span className="text-[11px] font-bold text-[#49341F] block">{slot.title}</span>
                          {renderItemPhotoUploader({
                            previewSrc: customSrc || slot.fallback,
                            label: customSrc ? 'Replace Photo' : 'Upload Custom Photo',
                            progressKey: slot.key,
                            uploadFieldKey: slot.key,
                            onClear: customSrc ? () => handleFieldChange(slot.key as any, '') : undefined,
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Ceremony Arch Photos (template-02 optional, template-05 4 events, template-11 optional per function) */}
            {photoConfig.eventPhotoMode !== 'none' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#8F6E3B] uppercase tracking-wider">
                    {photoConfig.eventPhotoMode === 'template-02'
                      ? 'Optional Ceremony Arch Photos'
                      : photoConfig.eventPhotoMode === 'template-11'
                        ? 'Ceremony Photos (Optional)'
                        : 'Ceremony Feature Photos'}
                  </span>
                  {(photoConfig.eventPhotoMode === 'template-02' || photoConfig.eventPhotoMode === 'template-11') && (
                    <span className="text-[10.5px] text-[#7A634E]">
                      {photoConfig.eventPhotoMode === 'template-11'
                        ? 'Leave blank for candlelit miniatures'
                        : 'Leave blank for clean floral frames'}
                    </span>
                  )}
                </div>
                <div className="space-y-2">
                  {evList.map((ev: any, idx: number) => {
                    const customSrc = ev.photo || fields[`evPhoto${idx + 1}`];
                    const t11Defaults = [
                      '/sheesh-mahal-assets/fn-mehendi.webp',
                      '/sheesh-mahal-assets/fn-sangeet.webp',
                      '/sheesh-mahal-assets/fn-wedding.webp',
                    ];
                    const defaultSrc =
                      photoConfig.eventPhotoMode === 'template-05'
                        ? `/images/templates/traditional-south-indian/ev${Math.min(
                          idx + 1,
                          4
                        )}.jpg`
                        : photoConfig.eventPhotoMode === 'template-11'
                          ? t11Defaults[idx % t11Defaults.length]
                          : '';
                    const activeSrc = customSrc || defaultSrc;
                    const busy = !!genericUploadProgress[`event_${idx}`];

                    return (
                      <div
                        key={idx}
                        id={`studio-slot-event-${idx}`}
                        onClick={() =>
                          focusPreviewSection('event', {
                            eventIndex: idx,
                            eventName: ev.name || '',
                          })
                        }
                        className={`flex items-center gap-3 p-2.5 rounded-xl bg-[#FAF7F0] border border-[#E4D8BA] cursor-pointer ${hlClass(`studio-slot-event-${idx}`)}`}
                      >
                        {activeSrc ? (
                          <div className="w-12 h-12 rounded-lg overflow-hidden border border-[#DFCEAF] bg-white shrink-0">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={activeSrc}
                              alt={ev.name || `Event ${idx + 1}`}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ) : (
                          <div className="w-12 h-12 rounded-lg border border-dashed border-[#C9B288] bg-white/80 flex items-center justify-center shrink-0 text-[#A77B35]">
                            <Camera className="w-4 h-4 opacity-75" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-serif font-bold text-[#2C2114] truncate">
                            {idx + 1}. {ev.name || `Function ${idx + 1}`}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            <label className="cursor-pointer inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 bg-[#A77B35] hover:bg-[#8F6E3B] text-white rounded-md transition-all">
                              {busy ? (
                                <>
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                  <span>Uploading...</span>
                                </>
                              ) : (
                                <>
                                  <Upload className="w-3 h-3" />
                                  <span>
                                    {activeSrc ? 'Change Photo' : 'Add Optional Photo'}
                                  </span>
                                </>
                              )}
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                disabled={busy}
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) {
                                    handleGenericImageUpload(
                                      `evPhoto${idx + 1}`,
                                      f,
                                      idx,
                                      'event'
                                    );
                                  }
                                }}
                                className="hidden"
                              />
                            </label>
                            {customSrc && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleEventChange(idx, 'photo', '');
                                  handleFieldChange(`evPhoto${idx + 1}` as any, '');
                                }}
                                className="text-[10.5px] font-medium px-2 py-1 rounded-md border border-[#E5D7BE] text-[#7A634E] hover:text-red-600 bg-white cursor-pointer"
                              >
                                Remove
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Template-05 Love Story Photos (5) */}
            {templateKey === 'template-05' && photoConfig.storyCount > 0 && (
              <div className="space-y-2.5 pt-2 border-t border-[#EFE7D5]">
                <span className="text-[11px] font-semibold text-[#8F6E3B] uppercase tracking-wider block">
                  Our Love Story Milestones (5 Photos &amp; Text)
                </span>
                {T5_DEFAULT_STORIES.map((st) => {
                  const i = st.num;
                  const currentImg =
                    fields[`storyImg${i}`] ||
                    `/images/templates/traditional-south-indian/story${i}.jpg`;
                  return (
                    <div
                      key={i}
                      id={`studio-slot-story-${i - 1}`}
                      onFocusCapture={() =>
                        focusPreviewSection('story', { itemIndex: i - 1 })
                      }
                      className={`p-3 bg-[#FAF7F0] border border-[#E4D8BA] rounded-xl space-y-2 ${hlClass(`studio-slot-story-${i - 1}`)}`}
                    >
                      {renderItemPhotoUploader({
                        previewSrc: currentImg,
                        label: `Change Story ${i} Photo`,
                        progressKey: `storyImg${i}`,
                        uploadFieldKey: `storyImg${i}`,
                      })}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={
                            fields[`storyTitle${i}`] !== undefined
                              ? fields[`storyTitle${i}`]
                              : st.title
                          }
                          onChange={(e) =>
                            handleFieldChange(`storyTitle${i}`, e.target.value)
                          }
                          placeholder="Milestone Title"
                          className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DFCEAF] bg-white focus:outline-none"
                        />
                        <input
                          type="text"
                          value={
                            fields[`storySub${i}`] !== undefined
                              ? fields[`storySub${i}`]
                              : st.sub
                          }
                          onChange={(e) =>
                            handleFieldChange(`storySub${i}`, e.target.value)
                          }
                          placeholder="Subtitle"
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none"
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={
                          fields[`storyDesc${i}`] !== undefined
                            ? fields[`storyDesc${i}`]
                            : st.desc
                        }
                        onChange={(e) =>
                          handleFieldChange(`storyDesc${i}`, e.target.value)
                        }
                        placeholder="Story Details..."
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none"
                      />
                    </div>
                  );
                })}
              </div>
            )}

            {/* Valentine Story & Polaroid Gallery Photos */}
            {templateKey === 'valentine' && (
              <>
                <div className="space-y-2.5">
                  <span className="text-[11px] font-semibold text-[#8F6E3B] uppercase tracking-wider block">
                    Story Chapter Photos (5 Chapters)
                  </span>
                  {storyList.map((st: any, idx: number) => (
                    <div
                      key={idx}
                      id={`studio-slot-story-${idx}`}
                      className={`rounded-xl ${hlClass(`studio-slot-story-${idx}`)}`}
                      onClick={() =>
                        focusPreviewSection('story', { itemIndex: idx })
                      }
                    >
                      {renderItemPhotoUploader({
                        previewSrc:
                          st.image ||
                          fields[`storyImg${idx + 1}`] ||
                          '/images/valentine/valentine-preview-card.jpg',
                        label: `Chapter ${idx + 1}: ${st.title || 'Photo'}`,
                        progressKey: `story_${idx}`,
                        uploadFieldKey: `storyImg${idx + 1}`,
                        index: idx,
                        itemType: 'story',
                        onClear:
                          st.image || fields[`storyImg${idx + 1}`]
                            ? () => {
                              handleStoryChange(idx, 'image', '');
                              handleFieldChange(
                                `storyImg${idx + 1}` as any,
                                ''
                              );
                            }
                            : undefined,
                      })}
                    </div>
                  ))}
                </div>

                <div className="space-y-2.5 pt-2 border-t border-[#EFE7D5]">
                  <span className="text-[11px] font-semibold text-[#8F6E3B] uppercase tracking-wider block">
                    Polaroid Gallery Photos (6 Slots)
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {[0, 1, 2, 3, 4, 5].map((idx) => (
                      <div
                        key={idx}
                        id={`studio-slot-gallery-${idx}`}
                        className={`rounded-xl ${hlClass(`studio-slot-gallery-${idx}`)}`}
                        onClick={() =>
                          focusPreviewSection('gallery', { itemIndex: idx })
                        }
                      >
                        {renderItemPhotoUploader({
                          previewSrc:
                            fields[`galleryImg${idx + 1}`] ||
                            '/images/valentine/valentine-preview-card.jpg',
                          label: `Gallery Photo ${idx + 1}`,
                          progressKey: `gallery_${idx}`,
                          uploadFieldKey: `galleryImg${idx + 1}`,
                          index: idx,
                          itemType: 'gallery',
                          onClear: fields[`galleryImg${idx + 1}`]
                            ? () =>
                              handleFieldChange(
                                `galleryImg${idx + 1}` as any,
                                ''
                              )
                            : undefined,
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Birthday 4 Memory Polaroid Photos */}
            {templateKey === 'birthday' && photoConfig.memoryCount > 0 && (
              <div className="space-y-2.5 pt-2 border-t border-[#EFE7D5]">
                <span className="text-[11px] font-semibold text-[#8F6E3B] uppercase tracking-wider block">
                  Memory Polaroid Photos (4 Memories)
                </span>
                {memList.map((mem: any, idx: number) => (
                  <div
                    key={idx}
                    id={`studio-slot-memory-${idx}`}
                    className={`rounded-xl ${hlClass(`studio-slot-memory-${idx}`)}`}
                    onClick={() =>
                      focusPreviewSection('memory', { itemIndex: idx })
                    }
                  >
                    {renderItemPhotoUploader({
                      previewSrc:
                        mem.image ||
                        fields[`memPhoto${idx + 1}`] ||
                        '/images/birthday/profile.jpg',
                      label: `Memory ${idx + 1} Photo`,
                      progressKey: `memory_${idx}`,
                      uploadFieldKey: `memPhoto${idx + 1}`,
                      index: idx,
                      itemType: 'memory',
                      onClear:
                        mem.image || fields[`memPhoto${idx + 1}`]
                          ? () => {
                            handleMemoryChange(idx, 'image', '');
                            handleFieldChange(`memPhoto${idx + 1}` as any, '');
                          }
                          : undefined,
                    })}
                  </div>
                ))}
              </div>
            )}
          </div>
        </AccordionStep>
      )}

      {/* ========================================================== */}
      {/* STEP 5 (or 4): CARD WORDS                                  */}
      {/* ========================================================== */}
      <AccordionStep
        stepNumber={stepNum.words}
        title="Card words"
        subtitle="Headlines, personal note & blessings"
        isOpen={openStep === 'words'}
        onToggle={() =>
          toggle('words', templateKey === 'valentine' || templateKey === 'birthday' ? 'letter' : 'hero')
        }
      >
        <div id="studio-slot-words" className={`space-y-3 ${hlClass('studio-slot-words')}`}>
          {(templateKey === 'date-planner' || templateKey === 'template-05') && (
            <div>
              <label className="block text-xs font-semibold text-[#49341F] mb-1">
                {templateKey === 'template-05' ? 'English Tagline' : 'Eyebrow Tag'}
              </label>
              <input
                type="text"
                value={fields.eyebrow || ''}
                onChange={(e) => handleFieldChange('eyebrow', e.target.value)}
                placeholder={
                  templateKey === 'template-05'
                    ? 'Two hearts, one journey'
                    : "LET'S PLAN"
                }
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
              />
            </div>
          )}

          {!isWedding && (
            <div>
              <label className="block text-xs font-semibold text-[#49341F] mb-1">
                Main Headline
              </label>
              <input
                type="text"
                value={fields.headline || ''}
                onChange={(e) => handleFieldChange('headline', e.target.value)}
                placeholder="Card Headline..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
              />
            </div>
          )}

          {templateKey === 'template-07' && (
            <div className="space-y-3">
              <div onFocusCapture={() => focusPreviewSection('hero')}>
                <label className="block text-xs font-semibold text-[#49341F] mb-1">
                  Top Sacred Invocation
                </label>
                <input
                  type="text"
                  value={fields.eyebrow ?? ''}
                  onChange={(e) => handleFieldChange('eyebrow', e.target.value)}
                  placeholder='Bismillah (or "With the blessings of Lord Ganesha")'
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                />
                <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                  {[
                    { label: 'Bismillah (Arabic)', val: 'Bismillah' },
                    { label: 'Shubh Vivah', val: 'Shubh Vivah' },
                    { label: 'Lord Ganesha', val: 'With the blessings of Lord Ganesha' },
                    { label: 'None', val: '' },
                  ].map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => {
                        focusPreviewSection('hero');
                        handleFieldChange('eyebrow', chip.val);
                      }}
                      className={`px-2.5 py-0.5 rounded-full text-[10.5px] border cursor-pointer transition-colors ${
                        (fields.eyebrow ?? '') === chip.val
                          ? 'bg-[#F5EEDB] border-[#A77B35] text-[#6B4E23] font-semibold'
                          : 'bg-white border-[#E4D8BA] text-[#5C4523] hover:border-[#A77B35]/60'
                      }`}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              </div>

              <div onFocusCapture={() => focusPreviewSection('hero')}>
                <label className="block text-xs font-semibold text-[#49341F] mb-1">
                  Formal Invitation Line
                </label>
                <textarea
                  rows={2}
                  value={fields.requestLine ?? 'WE REQUEST THE HONOUR OF\nYOUR PRESENCE AT THE'}
                  onChange={(e) => handleFieldChange('requestLine', e.target.value)}
                  placeholder={'WE REQUEST THE HONOUR OF\nYOUR PRESENCE AT THE'}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" onFocusCapture={() => focusPreviewSection('hero')}>
                <div>
                  <label className="block text-xs font-semibold text-[#49341F] mb-1">
                    Ceremony Script Title
                  </label>
                  <input
                    type="text"
                    value={fields.headline ?? 'Wedding Ceremony'}
                    onChange={(e) => handleFieldChange('headline', e.target.value)}
                    placeholder="Wedding Ceremony"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#49341F] mb-1">
                    Beloved Tagline (Optional)
                  </label>
                  <input
                    type="text"
                    value={fields.introLine ?? 'OF THEIR BELOVED DAUGHTER'}
                    onChange={(e) => handleFieldChange('introLine', e.target.value)}
                    placeholder="OF THEIR BELOVED DAUGHTER"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div onFocusCapture={() => focusPreviewSection('details')}>
                  <label className="block text-xs font-semibold text-[#49341F] mb-1">
                    Venue Heading Label
                  </label>
                  <input
                    type="text"
                    value={fields.venueLabel ?? 'VENUE:'}
                    onChange={(e) => handleFieldChange('venueLabel', e.target.value)}
                    placeholder="VENUE:"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                  />
                </div>
                <div onFocusCapture={() => focusPreviewSection('event')}>
                  <label className="block text-xs font-semibold text-[#49341F] mb-1">
                    Celebrations Slide Heading
                  </label>
                  <input
                    type="text"
                    value={fields.eventsHeading ?? 'Celebrations'}
                    onChange={(e) => handleFieldChange('eventsHeading', e.target.value)}
                    placeholder="Celebrations"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                  />
                </div>
              </div>
            </div>
          )}

          {templateKey === 'template-09' && (
            <div className="space-y-3">
              <div onFocusCapture={() => focusPreviewSection('hero')}>
                <label className="block text-xs font-semibold text-[#49341F] mb-1">
                  Slide 1 Top Line (Eyebrow)
                </label>
                <input
                  type="text"
                  value={fields.eyebrow ?? 'TOGETHER WITH THEIR FAMILIES'}
                  onChange={(e) => handleFieldChange('eyebrow', e.target.value)}
                  placeholder="TOGETHER WITH THEIR FAMILIES"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                />
              </div>

              <div onFocusCapture={() => focusPreviewSection('hero')}>
                <label className="block text-xs font-semibold text-[#49341F] mb-1">
                  Slide 1 Invitation Line
                </label>
                <textarea
                  rows={2}
                  value={fields.requestLine ?? 'INVITE YOU\nTO THEIR WEDDING CELEBRATION'}
                  onChange={(e) => handleFieldChange('requestLine', e.target.value)}
                  placeholder={'INVITE YOU\nTO THEIR WEDDING CELEBRATION'}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div onFocusCapture={() => focusPreviewSection('program')}>
                  <label className="block text-xs font-semibold text-[#49341F] mb-1">
                    Slide 2 Heading (Program)
                  </label>
                  <input
                    type="text"
                    value={fields.eventsHeading ?? 'PROGRAM'}
                    onChange={(e) => handleFieldChange('eventsHeading', e.target.value)}
                    placeholder="PROGRAM"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                  />
                </div>
                <div onFocusCapture={() => focusPreviewSection('details')}>
                  <label className="block text-xs font-semibold text-[#49341F] mb-1">
                    Slide 3 Heading (Details)
                  </label>
                  <input
                    type="text"
                    value={fields.detailsHeading ?? 'DETAILS'}
                    onChange={(e) => handleFieldChange('detailsHeading', e.target.value)}
                    placeholder="DETAILS"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                  />
                </div>
              </div>

              {/* 3 Editable Details Sections for Slide 3 ("The DETAILS") */}
              <div
                className="p-3 bg-[#FAF7F0] border border-[#E4D8BA] rounded-xl space-y-3"
                onFocusCapture={() => focusPreviewSection('details')}
              >
                <span className="text-[11px] font-semibold text-[#8F6E3B] uppercase tracking-wider block">
                  Slide 3 — Guest Details Sections
                </span>

                <div className="space-y-1.5">
                  <input
                    type="text"
                    value={fields.detail1Title ?? 'DRESS CODE'}
                    onChange={(e) => handleFieldChange('detail1Title', e.target.value)}
                    placeholder="Section 1 Title (e.g. DRESS CODE)"
                    className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:border-[#A77B35]"
                  />
                  <textarea
                    rows={2}
                    value={fields.detail1Body ?? ''}
                    onChange={(e) => handleFieldChange('detail1Body', e.target.value)}
                    placeholder="Semi-formal and elegant. Feel free to add a touch of pastel..."
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:border-[#A77B35]"
                  />
                </div>

                <div className="space-y-1.5">
                  <input
                    type="text"
                    value={fields.detail2Title ?? 'TRANSPORTATION'}
                    onChange={(e) => handleFieldChange('detail2Title', e.target.value)}
                    placeholder="Section 2 Title (e.g. TRANSPORTATION)"
                    className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:border-[#A77B35]"
                  />
                  <textarea
                    rows={2}
                    value={fields.detail2Body ?? ''}
                    onChange={(e) => handleFieldChange('detail2Body', e.target.value)}
                    placeholder="Shuttles will be available to transport guests..."
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:border-[#A77B35]"
                  />
                </div>

                <div className="space-y-1.5">
                  <input
                    type="text"
                    value={fields.detail3Title ?? 'ACCOMMODATION'}
                    onChange={(e) => handleFieldChange('detail3Title', e.target.value)}
                    placeholder="Section 3 Title (e.g. ACCOMMODATION)"
                    className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:border-[#A77B35]"
                  />
                  <textarea
                    rows={3}
                    value={fields.detail3Body ?? ''}
                    onChange={(e) => handleFieldChange('detail3Body', e.target.value)}
                    placeholder="We have reserved rooms for you at..."
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:border-[#A77B35]"
                  />
                </div>
              </div>
            </div>
          )}

          {templateKey === 'template-10' && (
            <div className="space-y-3">
              <div onFocusCapture={() => focusPreviewSection('ganesh')}>
                <label className="block text-xs font-semibold text-[#49341F] mb-1">
                  Scene 1 — Sacred Invocation / Sanskrit Blessing
                </label>
                <input
                  type="text"
                  value={fields.eyebrow ?? '॥ श्री गणेशाय नमः ॥'}
                  onChange={(e) => handleFieldChange('eyebrow', e.target.value)}
                  placeholder="॥ श्री गणेशाय नमः ॥"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                />
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  {[
                    { label: '॥ श्री गणेशाय नमः ॥', val: '॥ श्री गणेशाय नमः ॥' },
                    { label: 'ॐ श्री गणेशाय नमः', val: 'ॐ श्री गणेशाय नमः' },
                    { label: 'शुभ विवाह', val: 'शुभ विवाह' },
                    { label: 'With Divine Blessings', val: 'With Divine Blessings' },
                  ].map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => {
                        focusPreviewSection('ganesh');
                        handleFieldChange('eyebrow', chip.val);
                      }}
                      className={`px-2.5 py-0.5 rounded-full text-[10.5px] border cursor-pointer transition-colors ${
                        (fields.eyebrow ?? '') === chip.val
                          ? 'bg-[#F5EEDB] border-[#A77B35] text-[#6B4E23] font-semibold'
                          : 'bg-white border-[#E4D8BA] text-[#5C4523] hover:border-[#A77B35]/60'
                      }`}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              </div>

              <div
                className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                onFocusCapture={() => focusPreviewSection('closing')}
              >
                <div>
                  <label className="block text-xs font-semibold text-[#49341F] mb-1">
                    Final Scene Heading (Optional)
                  </label>
                  <input
                    type="text"
                    value={fields.closingHeading ?? ''}
                    onChange={(e) => handleFieldChange('closingHeading', e.target.value)}
                    placeholder={`${firstVal || 'Rahul'} & ${secondVal || 'Soniya'}`}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#49341F] mb-1">
                    Final Scene Blessing Line
                  </label>
                  <input
                    type="text"
                    value={fields.closingNote ?? 'With love & blessings'}
                    onChange={(e) => handleFieldChange('closingNote', e.target.value)}
                    placeholder="With love & blessings"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                  />
                </div>
              </div>
            </div>
          )}

          {templateKey === 'template-11' && (
            <div className="space-y-3.5">
              {/* Opening Gate Greeting */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" onFocusCapture={() => focusPreviewSection('hero')}>
                <div>
                  <label className="block text-xs font-semibold text-[#49341F] mb-1">
                    Opening Gate Script Line
                  </label>
                  <input
                    type="text"
                    value={fields.eyebrow ?? "You're invited"}
                    onChange={(e) => handleFieldChange('eyebrow', e.target.value)}
                    placeholder="You're invited"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#49341F] mb-1">
                    Opening Gate Subtitle
                  </label>
                  <input
                    type="text"
                    value={fields.headline ?? 'TO A WEDDING IN UDAIPUR'}
                    onChange={(e) => handleFieldChange('headline', e.target.value)}
                    placeholder="TO A WEDDING IN UDAIPUR"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                  />
                </div>
              </div>

              {/* Formal Arch Card Sacred Invocation & Lede */}
              <div className="p-3 bg-[#FAF7F0] border border-[#E4D8BA] rounded-xl space-y-2.5" onFocusCapture={() => focusPreviewSection('invitation')}>
                <span className="text-[11px] font-semibold text-[#8F6E3B] uppercase tracking-wider block">
                  Formal Arch Invitation Card
                </span>
                <div>
                  <label className="block text-[11px] font-semibold text-[#49341F] mb-1">
                    Sacred Invocation / Blessing Header
                  </label>
                  <input
                    type="text"
                    value={fields.sacredInvocation ?? '॥ श्री गणेशाय नमः ॥'}
                    onChange={(e) => handleFieldChange('sacredInvocation', e.target.value)}
                    placeholder="॥ श्री गणेशाय नमः ॥"
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:border-[#A77B35]"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {[
                      { label: '॥ श्री गणेशाय नमः ॥', val: '॥ श्री गणेशाय नमः ॥' },
                      { label: 'ॐ श्री गणेशाय नमः', val: 'ॐ श्री गणेशाय नमः' },
                      { label: 'Bismillah', val: 'Bismillah' },
                      { label: 'None', val: '' },
                    ].map((chip) => (
                      <button
                        key={chip.label}
                        type="button"
                        onClick={() => handleFieldChange('sacredInvocation', chip.val)}
                        className={`px-2 py-0.5 rounded-full text-[10px] border cursor-pointer transition-colors ${
                          (fields.sacredInvocation ?? '॥ श्री गणेशाय नमः ॥') === chip.val
                            ? 'bg-[#F5EEDB] border-[#A77B35] text-[#6B4E23] font-semibold'
                            : 'bg-white border-[#E4D8BA] text-[#5C4523]'
                        }`}
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#49341F] mb-1">
                    Formal Invitation Lede
                  </label>
                  <textarea
                    rows={2}
                    value={fields.requestLine ?? 'With the blessings of our elders, you are invited to the wedding of'}
                    onChange={(e) => handleFieldChange('requestLine', e.target.value)}
                    placeholder="With the blessings of our elders, you are invited to the wedding of"
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:border-[#A77B35]"
                  />
                </div>
              </div>

              {/* Our Story Milestones (3 Timeline Entries) */}
              <div className="p-3 bg-[#FAF7F0] border border-[#E4D8BA] rounded-xl space-y-2.5" onFocusCapture={() => focusPreviewSection('story')}>
                <span className="text-[11px] font-semibold text-[#8F6E3B] uppercase tracking-wider block">
                  Our Story — Timeline Milestones
                </span>
                {[
                  { n: 1, tKey: 'storyTitle1', dKey: 'storyDesc1', tPh: 'First Spark', dPh: 'An unhurried evening conversation that quietly turned into forever.' },
                  { n: 2, tKey: 'storyTitle2', dKey: 'storyDesc2', tPh: 'The Promise', dPh: 'Under quiet stars, a question asked and a lifetime answered.' },
                  { n: 3, tKey: 'storyTitle3', dKey: 'storyDesc3', tPh: 'November 2026', dPh: 'Gathering our families and dearest friends in Udaipur to begin our next chapter.' },
                ].map((ms) => (
                  <div key={ms.n} className="space-y-1.5 pt-1.5 first:pt-0 border-t first:border-t-0 border-[#EFE7D5]">
                    <input
                      type="text"
                      value={(fields as any)[ms.tKey] ?? ''}
                      onChange={(e) => handleFieldChange(ms.tKey as any, e.target.value)}
                      placeholder={`Milestone ${ms.n} Title (e.g. ${ms.tPh})`}
                      className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:border-[#A77B35]"
                    />
                    <textarea
                      rows={2}
                      value={(fields as any)[ms.dKey] ?? ''}
                      onChange={(e) => handleFieldChange(ms.dKey as any, e.target.value)}
                      placeholder={ms.dPh}
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:border-[#A77B35]"
                    />
                  </div>
                ))}
              </div>

              {/* Getting There & Where To Stay */}
              <div className="p-3 bg-[#FAF7F0] border border-[#E4D8BA] rounded-xl space-y-2" onFocusCapture={() => focusPreviewSection('travel')}>
                <span className="text-[11px] font-semibold text-[#8F6E3B] uppercase tracking-wider block">
                  Getting There &amp; Where to Stay
                </span>
                <input
                  type="text"
                  value={fields.travelLine1 ?? ''}
                  onChange={(e) => handleFieldChange('travelLine1', e.target.value)}
                  placeholder="Udaipur airport is 40 minutes away by car."
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:border-[#A77B35]"
                />
                <input
                  type="text"
                  value={fields.travelLine2 ?? ''}
                  onChange={(e) => handleFieldChange('travelLine2', e.target.value)}
                  placeholder="Udaipur City railway station is 20 minutes away."
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:border-[#A77B35]"
                />
                <input
                  type="text"
                  value={fields.stayTitle ?? ''}
                  onChange={(e) => handleFieldChange('stayTitle', e.target.value)}
                  placeholder="The Sheesh Mahal Pavilion, family wing"
                  className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:border-[#A77B35]"
                />
                <textarea
                  rows={2}
                  value={fields.stayInfo ?? ''}
                  onChange={(e) => handleFieldChange('stayInfo', e.target.value)}
                  placeholder="Rooms are reserved for family & friends across all celebrations."
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:border-[#A77B35]"
                />
              </div>

              {/* Dress Code */}
              <div className="p-3 bg-[#FAF7F0] border border-[#E4D8BA] rounded-xl space-y-2" onFocusCapture={() => focusPreviewSection('dress')}>
                <span className="text-[11px] font-semibold text-[#8F6E3B] uppercase tracking-wider block">
                  Dress Code &amp; Colour Hints
                </span>
                <input
                  type="text"
                  value={fields.dressIntro ?? ''}
                  onChange={(e) => handleFieldChange('dressIntro', e.target.value)}
                  placeholder="A colour for each function, if you'd like a hint."
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:border-[#A77B35]"
                />
                {[
                  { n: 1, tKey: 'dress1Title', nKey: 'dress1Note', tPh: 'Mehendi', nPh: 'Garden greens, blush rose & warm ivory' },
                  { n: 2, tKey: 'dress2Title', nKey: 'dress2Note', tPh: 'Sangeet', nPh: 'Midnight jewel tones, ruby & mirror gold' },
                  { n: 3, tKey: 'dress3Title', nKey: 'dress3Note', tPh: 'Wedding', nPh: 'Royal sindoor crimson, marigold & ivory' },
                ].map((dr) => (
                  <div key={dr.n} className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                    <input
                      type="text"
                      value={(fields as any)[dr.tKey] ?? ''}
                      onChange={(e) => handleFieldChange(dr.tKey as any, e.target.value)}
                      placeholder={dr.tPh}
                      className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:border-[#A77B35]"
                    />
                    <input
                      type="text"
                      value={(fields as any)[dr.nKey] ?? ''}
                      onChange={(e) => handleFieldChange(dr.nKey as any, e.target.value)}
                      placeholder={dr.nPh}
                      className="sm:col-span-2 px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:border-[#A77B35]"
                    />
                  </div>
                ))}
              </div>

              {/* Celebrations Heading & Closing Sign-Off */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div onFocusCapture={() => focusPreviewSection('celebrations')}>
                  <label className="block text-xs font-semibold text-[#49341F] mb-1">
                    Celebrations Section Title
                  </label>
                  <input
                    type="text"
                    value={fields.eventsHeading ?? 'The celebrations'}
                    onChange={(e) => handleFieldChange('eventsHeading', e.target.value)}
                    placeholder="The celebrations"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                  />
                </div>
                <div onFocusCapture={() => focusPreviewSection('closing')}>
                  <label className="block text-xs font-semibold text-[#49341F] mb-1">
                    Closing Family Sign-Off
                  </label>
                  <input
                    type="text"
                    value={fields.closingNote ?? ''}
                    onChange={(e) => handleFieldChange('closingNote', e.target.value)}
                    placeholder="With love, the Mewar & Rathore families"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                  />
                </div>
              </div>
            </div>
          )}

          {templateKey !== 'template-07' && templateKey !== 'template-09' && templateKey !== 'template-10' && (
            <div>
              <label className="block text-xs font-semibold text-[#49341F] mb-1">
                {templateKey === 'valentine'
                  ? 'Romantic Subheading'
                  : 'Personal Invitation Message'}
              </label>
              <textarea
                rows={3}
                value={fields.message || ''}
                onChange={(e) => handleFieldChange('message', e.target.value)}
                placeholder="Write your heartfelt message for guests..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
              />
            </div>
          )}

          {(templateKey === 'valentine' ||
            templateKey === 'birthday' ||
            templateKey === 'date-planner') && (
              <div onFocusCapture={() => focusPreviewSection('letter')}>
                <label className="block text-xs font-semibold text-[#49341F] mb-1">
                  {templateKey === 'valentine'
                    ? 'Wax-Sealed Love Letter'
                    : 'Heartfelt Envelope Letter'}
                </label>
                <textarea
                  rows={4}
                  value={fields.letterMessage || ''}
                  onChange={(e) =>
                    handleFieldChange('letterMessage', e.target.value)
                  }
                  placeholder="Write a personal letter inside the envelope..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                />
              </div>
            )}

          {(templateKey === 'template-06' || templateKey === 'template-08') && (
            <div
              className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1"
              onFocusCapture={() => focusPreviewSection('closing')}
            >
              <div>
                <label className="block text-xs font-semibold text-[#49341F] mb-1">
                  Closing Page Heading
                </label>
                <input
                  type="text"
                  value={fields.closingHeading ?? ''}
                  onChange={(e) =>
                    handleFieldChange('closingHeading', e.target.value)
                  }
                  placeholder="Your presence, our blessing"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#49341F] mb-1">
                  Closing Page Note
                </label>
                <input
                  type="text"
                  value={fields.closingNote ?? ''}
                  onChange={(e) =>
                    handleFieldChange('closingNote', e.target.value)
                  }
                  placeholder="With folded hands and open hearts, we await you"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
                />
              </div>
            </div>
          )}

          {templateKey === 'template-05' && (
            <div>
              <label className="block text-xs font-semibold text-[#49341F] mb-1">
                Closing Blessing
              </label>
              <input
                type="text"
                value={fields.closingBlessing || 'வாழ்க வளமுடன்'}
                onChange={(e) =>
                  handleFieldChange('closingBlessing', e.target.value)
                }
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
              />
            </div>
          )}
        </div>
      </AccordionStep>

      {/* ========================================================== */}
      {/* STEP 6 (or 5): MUSIC & REPLIES                             */}
      {/* ========================================================== */}
      <AccordionStep
        stepNumber={stepNum.music}
        title={templateKey === 'template-07' || templateKey === 'template-09' || templateKey === 'template-10' ? 'Music' : 'Music & replies'}
        subtitle={
          fields.songTitle ||
          (templateKey === 'template-07' || templateKey === 'template-09' || templateKey === 'template-10'
            ? 'Soundtrack selection'
            : 'Soundtrack & RSVP confirmation')
        }
        isOpen={openStep === 'music'}
        onToggle={() => toggle('music')}
      >
        <div id="studio-slot-music" className={`space-y-4 ${hlClass('studio-slot-music')}`}>
          {isWedding && templateKey !== 'template-07' && templateKey !== 'template-09' && templateKey !== 'template-10' && (
            <div>
              <label className="block text-xs font-semibold text-[#49341F] mb-1">
                RSVP Contact / WhatsApp Number
              </label>
              <input
                type="text"
                value={fields.rsvp || ''}
                onChange={(e) => handleFieldChange('rsvp', e.target.value)}
                placeholder="e.g. +91 98765 43210"
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:border-[#A77B35]"
              />
            </div>
          )}

          <div className="p-3.5 rounded-xl bg-[#FAF7F0] border border-[#E4D8BA] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8F6E3B] block">
                  Selected Soundtrack
                </span>
                <p className="text-xs font-serif font-bold text-[#2C2114] truncate mt-0.5">
                  {fields.songTitle || 'Aaj Sajeya — Goldie Sohel'}
                </p>
                <span className="text-[10.5px] text-[#7A634E] font-mono">
                  Starts at {formatSeconds(Number(fields.audioStartTime) || 0)}
                </span>
              </div>

              <button
                type="button"
                onClick={toggleAudioPreview}
                className="w-9 h-9 rounded-full bg-[#A77B35] hover:bg-[#8F6E3B] text-white flex items-center justify-center shrink-0 shadow-xs cursor-pointer transition-colors"
                title={isPlayingAudio ? 'Pause preview' : 'Play preview'}
              >
                {isPlayingAudio ? (
                  <Pause className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4 ml-0.5" />
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenMusicTab}
              className="w-full py-2 px-3 rounded-lg bg-white hover:bg-[#F5EEDB] border border-[#DFCDB0] text-[#8F6E3B] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Music className="w-3.5 h-3.5" />
              <span>Change Song or Upload Custom MP3 →</span>
            </button>

            {templateKey === 'template-11' && (
              <div
                className="pt-2.5 border-t border-[#E4D8BA] space-y-2"
                onFocusCapture={() => focusPreviewSection('song')}
              >
                <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#8F6E3B] block">
                  &ldquo;Our Song&rdquo; Player Card Text
                </span>
                <input
                  type="text"
                  value={fields.songTitle || ''}
                  onChange={(e) => handleFieldChange('songTitle', e.target.value)}
                  placeholder="Mangal Rang (Ramayana)"
                  className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:border-[#A77B35]"
                />
                <input
                  type="text"
                  value={fields.songSubtitle || ''}
                  onChange={(e) => handleFieldChange('songSubtitle', e.target.value)}
                  placeholder={`${firstVal || 'Aarav'} & ${secondVal || 'Meera'}`}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:border-[#A77B35]"
                />
              </div>
            )}
          </div>
        </div>
      </AccordionStep>
    </div>
  );
}
