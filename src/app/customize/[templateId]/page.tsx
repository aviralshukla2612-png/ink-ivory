'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Type,
  Sparkles,
  Check,
  ShoppingBag,
  Smartphone,
  Music,
  ExternalLink,
  Eye,
  Upload,
  Link as LinkIcon,
  Play,
  Pause,
  Heart,
  Volume2,
  Save,
  Globe,
  Loader2,
  AlertCircle,
  Calendar,
  Clock,
  MapPin,
  Users,
  Plus,
  Trash2,
  Camera,
  MoveVertical,
  MoveHorizontal,
  ZoomIn,
  RotateCcw,
  Search,
  X,
  ChevronLeft,
  ChevronRight,
  Sliders,
} from 'lucide-react';
import PublishModal from '@/components/editor/PublishModal';
import { resolveStageBackdrop } from '@/lib/studio/stageBackdrop';
import { StageBackdropLayer } from '@/components/studio/StageBackdropLayer';
import {
  AccordionStepId,
  StudioDetailsSteps,
  getTemplatePhotoConfig,
  splitNamesPair,
} from '@/components/editor/StudioDetailsSteps';
import { templatesData } from '@/data/templates';
import { EditableFields, DesignConfig, Template } from '@/types';
import { useCart } from '@/context/CartContext';
import { trackFunnelEvent } from '@/lib/marketing/pixel';
import {
  ALL_SONGS,
  SongItem,
  SONG_CATEGORIES,
  SongCategory,
  SONG_COUNTS,
} from '@/data/songs';

async function parseJsonSafely(res: Response): Promise<any> {
  const raw = await res.text().catch(() => '');
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return {
      success: false,
      error:
        res.status === 413
          ? 'Payload too large (please use a smaller image under 5 MB)'
          : `Request failed with status ${res.status}`,
    };
  }
}

function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(reader.error || new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

async function prepareImageForStudio(
  file: File
): Promise<{ uploadFile: File; previewDataUrl: string }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image decode error'));
      el.src = objectUrl;
    });

    const maxDim = 1600;
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    const needsResize = w > maxDim || h > maxDim;
    const needsCompress = file.size > 320 * 1024;

    if (!needsResize && !needsCompress) {
      const previewDataUrl = await readFileAsDataUrl(file);
      return { uploadFile: file, previewDataUrl };
    }

    const scale = needsResize ? Math.min(maxDim / w, maxDim / h) : 1;
    const targetW = Math.max(1, Math.round(w * scale));
    const targetH = Math.max(1, Math.round(h * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      const previewDataUrl = await readFileAsDataUrl(file);
      return { uploadFile: file, previewDataUrl };
    }
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const preferWebp = /png|webp/i.test(file.type || file.name);
    const targetMime = preferWebp ? 'image/webp' : 'image/jpeg';
    let blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, targetMime, 0.84));
    let actualMime = blob?.type || targetMime;
    if (!blob || !/^image\/(jpeg|webp|png)$/i.test(actualMime)) {
      blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', 0.84));
      actualMime = 'image/jpeg';
    }
    if (!blob) {
      const previewDataUrl = await readFileAsDataUrl(file);
      return { uploadFile: file, previewDataUrl };
    }

    const ext = actualMime.includes('webp') ? '.webp' : actualMime.includes('png') ? '.png' : '.jpg';
    const baseName = file.name.replace(/\.[^/.]+$/, '') || 'photo';
    const uploadFile = new File([blob], `${baseName}${ext}`, { type: actualMime });
    const previewDataUrl = await readFileAsDataUrl(blob);
    return { uploadFile, previewDataUrl };
  } catch {
    const previewDataUrl = await readFileAsDataUrl(file).catch(() => '');
    return { uploadFile: file, previewDataUrl };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function buildCompactDraftFields(source: EditableFields): EditableFields {
  const fullJson = JSON.stringify(source);
  if (fullJson.length <= 700_000) return source;

  const compact: any = { ...source };
  const stripLargeDataUri = (v: unknown, threshold: number) =>
    typeof v === 'string' && v.startsWith('data:') && v.length > threshold ? undefined : v;

  Object.keys(compact).forEach((k) => {
    compact[k] = stripLargeDataUri(compact[k], 120_000);
  });
  (['events', 'story', 'memories'] as const).forEach((arrKey) => {
    if (Array.isArray(compact[arrKey])) {
      compact[arrKey] = compact[arrKey].map((item: any) =>
        item && typeof item === 'object'
          ? {
            ...item,
            photo: stripLargeDataUri(item.photo, 120_000),
            image: stripLargeDataUri(item.image, 120_000),
          }
          : item
      );
    }
  });
  return compact;
}

export default function CustomizePage() {
  const params = useParams();
  const router = useRouter();
  const templateId = (params?.templateId as string) || 'template-01';

  const baseTemplate =
    templatesData.find(
      (t) =>
        t.id === templateId ||
        t.slug === templateId ||
        t.liveDemoUrl?.includes(templateId) ||
        (templateId === 'date-planner' && t.liveDemoUrl === '/date-planner') ||
        (templateId === 'valentine' && t.liveDemoUrl === '/valentine') ||
        (templateId === 'birthday' && t.liveDemoUrl === '/birthday') ||
        (templateId === 'template-02' && t.liveDemoUrl === '/template-02') ||
        (templateId === 'template-03' && t.liveDemoUrl === '/template-03') ||
        (templateId === 'template-04' && t.liveDemoUrl === '/template-04') ||
        (templateId === 'template-05' && t.liveDemoUrl === '/template-05') ||
        (templateId === 'template-06' && t.liveDemoUrl === '/template-06') ||
        (templateId === 'template-07' && t.liveDemoUrl === '/template-07') ||
        (templateId === 'template-08' && t.liveDemoUrl === '/template-08') ||
        (templateId === 'template-09' && t.liveDemoUrl === '/template-09') ||
        (templateId === 'template-10' && t.liveDemoUrl === '/template-10') ||
        (templateId === 'template-11' && t.liveDemoUrl === '/template-11')
    ) || templatesData[0];

  // Dynamic admin-managed template metadata and price
  const [liveTemplate, setLiveTemplate] = useState<Template>(baseTemplate);
  const [templatePrice, setTemplatePrice] = useState<number>(baseTemplate.price);
  const [isAppEmbedded, setIsAppEmbedded] = useState(false);

  const liveDemoRoute = useMemo(() => {
    const raw = String(liveTemplate?.liveDemoUrl || '').trim();
    if (!raw) return '';
    const pathOnly = raw.startsWith('http')
      ? (() => { try { return new URL(raw).pathname; } catch { return ''; } })()
      : raw.split('?')[0];
    return pathOnly.startsWith('/') ? pathOnly : '';
  }, [liveTemplate]);

  // Resolve template key from URL, static catalog, or live server liveDemoUrl
  const getTemplateKey = () => {
    const route = liveDemoRoute.toLowerCase();
    if (
      route === '/template-16' ||
      templateId === 'template-16' ||
      templateId === 'tpl-valentine-teddy-16' ||
      templateId === 'teddy-day' ||
      baseTemplate.id === 'tpl-valentine-teddy-16' ||
      baseTemplate.liveDemoUrl === '/template-16'
    ) {
      return 'template-16';
    }
    if (
      route === '/template-15' ||
      templateId === 'template-15' ||
      templateId === 'tpl-valentine-chocolate-15' ||
      templateId === 'chocolate-day' ||
      baseTemplate.id === 'tpl-valentine-chocolate-15' ||
      baseTemplate.liveDemoUrl === '/template-15'
    ) {
      return 'template-15';
    }
    if (
      route === '/template-14' ||
      templateId === 'template-14' ||
      templateId === 'tpl-valentine-rose-14' ||
      templateId === 'eternal-rose' ||
      baseTemplate.id === 'tpl-valentine-rose-14' ||
      baseTemplate.liveDemoUrl === '/template-14'
    ) {
      return 'template-14';
    }
    if (
      route === '/template-13' ||
      templateId === 'template-13' ||
      templateId === 'tpl-valentine-propose-13' ||
      templateId === 'tpl-valentine-promise-13' ||
      templateId === 'midnight-promise' ||
      baseTemplate.id === 'tpl-valentine-propose-13' ||
      baseTemplate.liveDemoUrl === '/template-13'
    ) {
      return 'template-13';
    }
    if (
      route === '/template-12' ||
      templateId === 'template-12' ||
      templateId === 'tpl-wedding-night-12' ||
      templateId === 'a-night-to-remember' ||
      baseTemplate.id === 'tpl-wedding-night-12' ||
      baseTemplate.liveDemoUrl === '/template-12'
    ) {
      return 'template-12';
    }
    if (
      route === '/template-11' ||
      templateId === 'template-11' ||
      templateId === 'tpl-wedding-sheesh-mahal-11' ||
      templateId === 'sheesh-mahal-mirror-palace-wedding' ||
      baseTemplate.id === 'tpl-wedding-sheesh-mahal-11' ||
      baseTemplate.liveDemoUrl === '/template-11'
    ) {
      return 'template-11';
    }
    if (
      route === '/template-10' ||
      templateId === 'template-10' ||
      templateId === 'tpl-wedding-storybook-10' ||
      templateId === 'lotus-temple-animated-wedding' ||
      baseTemplate.id === 'tpl-wedding-storybook-10' ||
      baseTemplate.liveDemoUrl === '/template-10'
    ) {
      return 'template-10';
    }
    if (
      route === '/template-09' ||
      templateId === 'template-09' ||
      templateId === 'tpl-wedding-editorial-09' ||
      templateId === 'black-gold-editorial-video' ||
      baseTemplate.id === 'tpl-wedding-editorial-09' ||
      baseTemplate.liveDemoUrl === '/template-09'
    ) {
      return 'template-09';
    }
    if (
      route === '/template-08' ||
      templateId === 'template-08' ||
      templateId === 'tpl-wedding-jaipur-08' ||
      templateId === 'royal-jaipur-palace-story' ||
      baseTemplate.id === 'tpl-wedding-jaipur-08' ||
      baseTemplate.liveDemoUrl === '/template-08'
    ) {
      return 'template-08';
    }
    if (
      route === '/template-07' ||
      templateId === 'template-07' ||
      templateId === 'tpl-wedding-mughal-07' ||
      templateId === 'royal-mughal-archway-wedding' ||
      baseTemplate.id === 'tpl-wedding-mughal-07' ||
      baseTemplate.liveDemoUrl === '/template-07'
    ) {
      return 'template-07';
    }
    if (
      route === '/template-06' ||
      templateId === 'template-06' ||
      templateId === 'tpl-wedding-terrace-06' ||
      templateId === 'royal-terrace-palace-wedding' ||
      baseTemplate.id === 'tpl-wedding-terrace-06' ||
      baseTemplate.liveDemoUrl === '/template-06'
    ) {
      return 'template-06';
    }
    if (
      route === '/date-planner' ||
      templateId === 'date-planner' ||
      templateId === 'tpl-date-planner-07' ||
      templateId === 'our-date-planner' ||
      baseTemplate.id === 'tpl-date-planner-07' ||
      baseTemplate.liveDemoUrl === '/date-planner'
    ) {
      return 'date-planner';
    }
    if (
      route === '/template-05' ||
      templateId === 'template-05' ||
      templateId === 'tpl-wedding-south-indian-05' ||
      templateId === 'traditional-south-indian-wedding' ||
      baseTemplate.id === 'tpl-wedding-south-indian-05' ||
      baseTemplate.liveDemoUrl === '/template-05'
    ) {
      return 'template-05';
    }
    if (
      route === '/template-04' ||
      templateId === 'template-04' ||
      templateId === 'tpl-wedding-paper-palace-04' ||
      templateId === 'paper-palace-wedding' ||
      baseTemplate.id === 'tpl-wedding-paper-palace-04' ||
      baseTemplate.liveDemoUrl === '/template-04'
    ) {
      return 'template-04';
    }
    if (
      route === '/template-02' ||
      templateId === 'template-02' ||
      templateId === 'tpl-anniversary-gold-02' ||
      baseTemplate.id === 'tpl-anniversary-gold-02' ||
      baseTemplate.liveDemoUrl === '/template-02'
    ) {
      return 'template-02';
    }
    if (
      route === '/template-03' ||
      templateId === 'template-03' ||
      templateId === 'tpl-engagement-garden-03' ||
      baseTemplate.id === 'tpl-engagement-garden-03' ||
      baseTemplate.liveDemoUrl === '/template-03'
    ) {
      return 'template-03';
    }
    if (
      route === '/valentine' ||
      templateId === 'valentine' ||
      templateId === 'tpl-valentine-velvet-05' ||
      baseTemplate.id === 'tpl-valentine-velvet-05' ||
      baseTemplate.liveDemoUrl === '/valentine'
    ) {
      return 'valentine';
    }
    if (
      route === '/birthday' ||
      templateId === 'birthday' ||
      templateId === 'tpl-birthday-botanical-04' ||
      templateId === 'interactive-birthday-celebration' ||
      baseTemplate.id === 'tpl-birthday-botanical-04' ||
      baseTemplate.liveDemoUrl === '/birthday'
    ) {
      return 'birthday';
    }
    return 'template-01';
  };

  const templateKey = getTemplateKey();
  const photoConfig = useMemo(() => getTemplatePhotoConfig(templateKey), [templateKey]);
  const { cart, addToCart } = useCart();

  useEffect(() => {
    fetch(`/api/templates/${encodeURIComponent(templateId)}`, { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data) {
          setLiveTemplate((prev: Template) => ({ ...prev, ...data.data }));
          if (typeof data.data.price === 'number') {
            setTemplatePrice(data.data.price);
          }
          if (data.data.defaultFields && typeof data.data.defaultFields === 'object') {
            setFields((prev) => ({
              ...data.data.defaultFields,
              ...prev,
              names: prev.names || data.data.defaultFields.names,
            }));
          }
        }
      })
      .catch((e) => console.error('Failed to fetch live template price:', e));
  }, [templateId]);

  // State for editable fields
  const [fields, setFields] = useState<EditableFields>(() => {
    let saved: Partial<EditableFields> = {};
    if (typeof window !== 'undefined') {
      try {
        const stored = sessionStorage.getItem(`ink_ivory_custom_${templateKey}`);
        if (stored) {
          saved = JSON.parse(stored);
          // Purge any expired/dead blob: URLs from previous sessions
          Object.keys(saved).forEach((k) => {
            const val = (saved as any)[k];
            if (typeof val === 'string' && val.startsWith('blob:')) {
              delete (saved as any)[k];
            }
          });
        }
      } catch (e) { }
    }
    const defaultEvents = baseTemplate.defaultFields.events || (templateKey === 'template-02' ? [
      { name: 'Haldi', icon: 'haldi', date: 'Friday, 12 February 2027', time: '10:00 AM', venue: 'Family home, Jaipur' },
      { name: 'Mehendi', icon: 'mehendi', date: 'Friday, 12 February 2027', time: '4:00 PM', venue: 'The courtyard, Jaipur' },
      { name: 'Sangeet', icon: 'sangeet', date: 'Friday, 12 February 2027', time: '8:00 PM', venue: 'Rooftop lawns, Jaipur' },
      { name: 'Wedding', icon: 'wedding', date: 'Saturday, 13 February 2027', time: '7:30 PM', venue: 'Rambagh Palace, Jaipur' },
      { name: 'Reception', icon: 'reception', date: 'Sunday, 14 February 2027', time: '8:00 PM', venue: 'Rambagh Palace, Jaipur' },
    ] : undefined);

    return {
      ...baseTemplate.defaultFields,
      audioSource: baseTemplate.defaultFields.audioSource || '/audio/aaj-sajeya.mp3',
      events: saved.events || defaultEvents,
      ...saved,
    };
  });

  // State for design styling
  const [design, setDesign] = useState<DesignConfig>({
    ...baseTemplate.designConfig,
  });

  const [activeTab, setActiveTab] = useState<'text' | 'music'>('text');
  const [openStep, setOpenStep] = useState<AccordionStepId | null>('names');
  const [activeHighlightSlot, setActiveHighlightSlot] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<'preview' | 'edit'>('edit');
  const [isSavedToCart, setIsSavedToCart] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioCurrentTime, setAudioCurrentTime] = useState<number>(() => Number(fields.audioStartTime) || 0);
  const [customUrlInput, setCustomUrlInput] = useState('');
  const [audioDuration, setAudioDuration] = useState<number>(240);
  const [isUploadingAudio, setIsUploadingAudio] = useState(false);
  const [audioUploadMessage, setAudioUploadMessage] = useState<string | null>(null);
  const [audioUploadError, setAudioUploadError] = useState<string | null>(null);

  // 100 Iconic Soundtracks: Search, Category Filters, and Pagination
  const [songSearchQuery, setSongSearchQuery] = useState('');
  const [selectedSongCategory, setSelectedSongCategory] = useState<SongCategory>('All');
  const [songCurrentPage, setSongCurrentPage] = useState(1);
  const SONGS_PER_PAGE = 6;

  const filteredSongs = useMemo(() => {
    let list = ALL_SONGS;
    if (selectedSongCategory !== 'All') {
      list = list.filter((s) => s.category === selectedSongCategory);
    }
    if (songSearchQuery.trim()) {
      const q = songSearchQuery.toLowerCase().trim();
      list = list.filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          s.movie.toLowerCase().includes(q) ||
          s.artist.toLowerCase().includes(q) ||
          s.tag.toLowerCase().includes(q) ||
          `#${s.number}`.includes(q) ||
          String(s.number) === q
      );
    }
    return list;
  }, [selectedSongCategory, songSearchQuery]);

  const totalSongPages = Math.max(1, Math.ceil(filteredSongs.length / SONGS_PER_PAGE));
  const activeSongPage = Math.min(songCurrentPage, totalSongPages);

  const paginatedSongs = useMemo(() => {
    const start = (activeSongPage - 1) * SONGS_PER_PAGE;
    return filteredSongs.slice(start, start + SONGS_PER_PAGE);
  }, [filteredSongs, activeSongPage]);

  const handleCategoryChange = (cat: SongCategory) => {
    setSelectedSongCategory(cat);
    setSongCurrentPage(1);
  };

  const handleSearchChange = (query: string) => {
    setSongSearchQuery(query);
    setSongCurrentPage(1);
  };

  // Persistent Draft & Try-Before-You-Publish State
  const [addingToCart, setAddingToCart] = useState(false);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [isDraftSaving, setIsDraftSaving] = useState(false);
  const [draftSaveStatus, setDraftSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Load existing draft or cart item if in query params, bootstrap guest session cookie, and bridge Expo WebView messages
  useEffect(() => {
    if (typeof window === 'undefined') return;
    fetch('/api/user/me', { credentials: 'include' }).catch(() => { });
    const sp = new URLSearchParams(window.location.search);
    const embeddedApp = sp.get('embedded') === 'app';
    setIsAppEmbedded(embeddedApp);
    if (embeddedApp) {
      // Ensure guest cookie exists cleanly before uploading photos inside Expo WebView
      fetch('/api/drafts', { credentials: 'include' }).catch(() => { });
    }
    const existingDraftId = sp.get('draftId');
    const cartItemId = sp.get('cartItemId');

    if (cartItemId) {
      const cartItem = cart.find((i) => i.customizedId === cartItemId);
      if (cartItem) {
        if (cartItem.customization) setFields((prev) => ({ ...prev, ...cartItem.customization }));
        if (cartItem.designConfig) setDesign((prev) => ({ ...prev, ...cartItem.designConfig }));
        if (cartItem.draftId && !existingDraftId) setDraftId(cartItem.draftId);
      }
    }

    if (existingDraftId) {
      setDraftId(existingDraftId);
      fetch(`/api/drafts/${existingDraftId}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.success && data.draft) {
            if (data.draft.fields) setFields((prev) => ({ ...prev, ...data.draft.fields }));
            if (data.draft.design) setDesign((prev) => ({ ...prev, ...data.draft.design }));
          }
        })
        .catch((err) => console.error('Failed to load draft:', err));
    }
  }, [cart]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleNativeHydrate = (event: MessageEvent) => {
      if (event.origin && event.origin !== window.location.origin) return;
      try {
        const msg = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        if (!msg || typeof msg !== 'object') return;
        if (msg.type === 'YAM_APP_HYDRATE_FIELDS' && msg.payload) {
          if (msg.payload.fields && typeof msg.payload.fields === 'object') {
            setFields((prev) => ({ ...prev, ...msg.payload.fields }));
          }
          if (msg.payload.design && typeof msg.payload.design === 'object') {
            setDesign((prev) => ({ ...prev, ...msg.payload.design }));
          }
        }
      } catch { }
    };
    window.addEventListener('message', handleNativeHydrate);
    return () => window.removeEventListener('message', handleNativeHydrate);
  }, []);

  const hasTrackedViewContentRef = useRef(false);
  const hasTrackedCustomizeRef = useRef(false);

  useEffect(() => {
    if (hasTrackedViewContentRef.current) return;
    hasTrackedViewContentRef.current = true;
    trackFunnelEvent({
      eventName: 'ViewContent',
      contentIds: [baseTemplate.id],
      contentName: baseTemplate.title,
      contentCategory: baseTemplate.occasion,
      value: Number(baseTemplate.price ?? 299),
      currency: 'INR',
    });
  }, [baseTemplate.id, baseTemplate.title, baseTemplate.occasion, baseTemplate.price]);

  // Save Draft to Server Function
  const saveDraftToServer = async (overrideStatus?: string): Promise<string | null> => {
    setIsDraftSaving(true);
    setDraftSaveStatus('saving');
    try {
      const compactFields = buildCompactDraftFields(fields);
      const res = await fetch('/api/drafts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: draftId || undefined,
          templateId: liveTemplate.id || baseTemplate.id,
          title: `${fields.names || liveTemplate.title || baseTemplate.title} Invitation`,
          fields: compactFields,
          design,
          customAudioUrl: fields.audioSource,
          customAudioTitle: fields.songTitle,
          status: overrideStatus || 'DRAFT',
        }),
      });
      const data = await parseJsonSafely(res);
      if (res.ok && data?.success && data?.draft) {
        setDraftId(data.draft.id);
        setDraftSaveStatus('saved');
        setHasUnsavedChanges(false);
        if (!hasTrackedCustomizeRef.current) {
          hasTrackedCustomizeRef.current = true;
          trackFunnelEvent({
            eventName: 'CustomizeProduct',
            contentIds: [baseTemplate.id],
            contentName: baseTemplate.title,
            contentCategory: baseTemplate.occasion,
            value: Number(baseTemplate.price ?? 299),
            currency: 'INR',
          });
        }
        setTimeout(() => setDraftSaveStatus('idle'), 2500);
        return data.draft.id;
      } else {
        setDraftSaveStatus('error');
        setTimeout(() => setDraftSaveStatus('idle'), 3000);
        return null;
      }
    } catch (e) {
      console.error('Error saving draft:', e);
      setDraftSaveStatus('error');
      setTimeout(() => setDraftSaveStatus('idle'), 3000);
      return null;
    } finally {
      setIsDraftSaving(false);
    }
  };

  const audioPreviewRef = useRef<HTMLAudioElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const lastFocusRef = useRef<{
    section: string;
    eventIndex?: number;
    eventName?: string;
    itemIndex?: number;
  } | null>(null);
  const suppressReverseSyncUntilRef = useRef<number>(0);
  const lastReverseSyncKeyRef = useRef<string>('');
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollSlotTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeTabRef = useRef(activeTab);
  activeTabRef.current = activeTab;
  const photoConfigRef = useRef(photoConfig);
  photoConfigRef.current = photoConfig;

  // Left -> Right Sync: scrolling or browsing inside the left phone preview automatically
  // opens the matching accordion step on the right panel and highlights the active upload/edit slot.
  useEffect(() => {
    const handlePreviewSync = (e: MessageEvent) => {
      if (e.origin && e.origin !== window.location.origin) return;
      if (!e.data || e.data.type !== 'INK_IVORY_PREVIEW_ACTIVE_SECTION') return;
      if (Date.now() < suppressReverseSyncUntilRef.current) return;
      if (activeTabRef.current !== 'text') return;

      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;

      const payload = e.data.payload || {};
      const sec = String(payload.section || '').trim();
      if (!sec) return;

      const pc = photoConfigRef.current;
      let targetStep: AccordionStepId = 'names';
      let domScrollId = 'studio-slot-names';
      let highlightKey = 'studio-slot-names';

      if (sec === 'photo') {
        const requestedSlot = String(payload.slotId || '').trim();
        if (requestedSlot === 'groomPhotoUrl' || requestedSlot === 'bridePhotoUrl') {
          targetStep = 'photos';
          domScrollId = `studio-slot-${requestedSlot}`;
          highlightKey = domScrollId;
        } else if (pc.hasHeroPhoto) {
          targetStep = 'photos';
          domScrollId = 'photo-framing-studio';
          highlightKey = 'studio-slot-photo';
        } else if (pc.hasCouplePortraits) {
          targetStep = 'photos';
          domScrollId = 'studio-slot-couple-portraits';
          highlightKey = 'studio-slot-couple-portraits';
        } else if (pc.totalSlots > 0) {
          targetStep = 'photos';
          domScrollId = 'studio-slot-photos';
          highlightKey = 'studio-slot-photos';
        }
      } else if (sec === 'ringsPhoto' || sec === 'venuePhoto' || sec === 'endPhoto') {
        if (pc.hasFeaturePhotos) {
          targetStep = 'photos';
          domScrollId = `studio-slot-feature-${sec}`;
          highlightKey = domScrollId;
        } else {
          targetStep = sec === 'endPhoto' ? 'words' : 'when_where';
          domScrollId = `studio-slot-${targetStep}`;
          highlightKey = domScrollId;
        }
      } else if (sec === 'memory') {
        const idx = typeof payload.itemIndex === 'number' ? Math.max(0, payload.itemIndex) : 0;
        if (pc.memoryCount > 0) {
          targetStep = 'photos';
          domScrollId = `studio-slot-memory-${idx}`;
          highlightKey = domScrollId;
        } else {
          targetStep = 'words';
          domScrollId = 'studio-slot-words';
          highlightKey = domScrollId;
        }
      } else if (sec === 'story') {
        const idx = typeof payload.itemIndex === 'number' ? Math.max(0, payload.itemIndex) : 0;
        if (pc.storyCount > 0) {
          targetStep = 'photos';
          domScrollId = `studio-slot-story-${idx}`;
          highlightKey = domScrollId;
        } else {
          targetStep = 'when_where';
          domScrollId = 'studio-slot-when_where';
          highlightKey = domScrollId;
        }
      } else if (sec === 'gallery') {
        const idx = typeof payload.itemIndex === 'number' ? Math.max(0, payload.itemIndex) : 0;
        if (pc.galleryCount > 0) {
          targetStep = 'photos';
          domScrollId = `studio-slot-gallery-${idx}`;
          highlightKey = domScrollId;
        } else {
          targetStep = 'photos';
          domScrollId = 'studio-slot-photos';
          highlightKey = domScrollId;
        }
      } else if (sec === 'event') {
        const evIdx = typeof payload.eventIndex === 'number' ? Math.max(0, payload.eventIndex) : 0;
        if (payload.preferPhoto && pc.eventPhotoMode !== 'none') {
          targetStep = 'photos';
          domScrollId = `studio-slot-event-${evIdx}`;
          highlightKey = domScrollId;
        } else {
          targetStep = 'when_where';
          domScrollId = `studio-slot-event-edit-${evIdx}`;
          highlightKey = domScrollId;
        }
      } else if (sec === 'family') {
        targetStep = templateKey === 'valentine' ? 'words' : 'family';
        domScrollId = `studio-slot-${targetStep}`;
        highlightKey = domScrollId;
      } else if (sec === 'when_where' || sec === 'details') {
        targetStep = 'when_where';
        domScrollId = 'studio-slot-when_where';
        highlightKey = domScrollId;
      } else if (sec === 'words' || sec === 'letter' || sec === 'wish') {
        targetStep = 'words';
        domScrollId = 'studio-slot-words';
        highlightKey = domScrollId;
      } else if (sec === 'rsvp') {
        targetStep = 'music';
        domScrollId = 'studio-slot-music';
        highlightKey = domScrollId;
      } else {
        targetStep = 'names';
        domScrollId = 'studio-slot-names';
        highlightKey = domScrollId;
      }

      const syncKey = `${targetStep}:${domScrollId}`;
      if (lastReverseSyncKeyRef.current === syncKey) return;
      lastReverseSyncKeyRef.current = syncKey;

      setOpenStep(targetStep);
      setActiveHighlightSlot(highlightKey);
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = setTimeout(() => {
        setActiveHighlightSlot((cur) => (cur === highlightKey ? null : cur));
      }, 2200);

      if (scrollSlotTimerRef.current) clearTimeout(scrollSlotTimerRef.current);
      scrollSlotTimerRef.current = setTimeout(() => {
        const el =
          document.getElementById(domScrollId) ||
          document.getElementById(`studio-slot-${targetStep}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 140);
    };

    window.addEventListener('message', handlePreviewSync);
    return () => {
      window.removeEventListener('message', handlePreviewSync);
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
      if (scrollSlotTimerRef.current) clearTimeout(scrollSlotTimerRef.current);
    };
  }, [templateKey]);

  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [photoUploadError, setPhotoUploadError] = useState<string | null>(null);
  const [photoUploadSuccess, setPhotoUploadSuccess] = useState<string | null>(null);
  const [customPhotoUrlInput, setCustomPhotoUrlInput] = useState('');
  const [saveBannerMessage, setSaveBannerMessage] = useState<string | null>(null);
  const [genericUploadProgress, setGenericUploadProgress] = useState<Record<string, boolean>>({});

  // Auto-save debounce effect (saves after active media uploads complete so draft never carries huge raw base64 blobs)
  useEffect(() => {
    if (!hasUnsavedChanges) return;
    if (isUploadingPhoto || Object.values(genericUploadProgress).some(Boolean)) return;
    const timer = setTimeout(() => {
      saveDraftToServer();
    }, 5000);
    return () => clearTimeout(timer);
  }, [fields, design, hasUnsavedChanges, isUploadingPhoto, genericUploadProgress]);

  const safeSessionSave = (updated: EditableFields) => {
    if (typeof window === 'undefined') return;
    const keysToWrite =
      templateKey === 'template-01'
        ? [`ink_ivory_custom_${templateKey}`, 'ink_ivory_custom_wedding_data']
        : [`ink_ivory_custom_${templateKey}`];
    try {
      const raw = JSON.stringify(updated);
      keysToWrite.forEach((k) => sessionStorage.setItem(k, raw));
    } catch (e) {
      try {
        const compact: any = { ...updated };
        Object.keys(compact).forEach((k) => {
          if (typeof compact[k] === 'string' && compact[k].startsWith('data:') && compact[k].length > 50000) {
            delete compact[k];
          }
        });
        if (Array.isArray(compact.events)) {
          compact.events = compact.events.map((ev: any) =>
            ev && typeof ev.photo === 'string' && ev.photo.startsWith('data:') && ev.photo.length > 50000
              ? { ...ev, photo: undefined }
              : ev
          );
        }
        if (Array.isArray(compact.story)) {
          compact.story = compact.story.map((st: any) =>
            st && typeof st.image === 'string' && st.image.startsWith('data:') && st.image.length > 50000
              ? { ...st, image: undefined }
              : st
          );
        }
        if (Array.isArray(compact.memories)) {
          compact.memories = compact.memories.map((m: any) =>
            m && typeof m.image === 'string' && m.image.startsWith('data:') && m.image.length > 50000
              ? { ...m, image: undefined }
              : m
          );
        }
        const compactRaw = JSON.stringify(compact);
        keysToWrite.forEach((k) => sessionStorage.setItem(k, compactRaw));
      } catch (err) { }
    }
  };

  const postCustomUpdate = (updated: EditableFields) => {
    try {
      iframeRef.current?.contentWindow?.postMessage(
        { type: 'INK_IVORY_CUSTOM_UPDATE', payload: updated },
        window.location.origin
      );
    } catch (e) { }
  };

  const focusPreviewSection = (
    section: string,
    meta?: { eventIndex?: number; eventName?: string; itemIndex?: number }
  ) => {
    const payload = { section, ...meta };
    lastFocusRef.current = payload;
    suppressReverseSyncUntilRef.current = Date.now() + 950;
    lastReverseSyncKeyRef.current = '';
    setActiveHighlightSlot(null);
    if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    try {
      iframeRef.current?.contentWindow?.postMessage(
        { type: 'INK_IVORY_FOCUS_SECTION', payload },
        window.location.origin
      );
    } catch (e) { }
  };

  const getEffectivePhoto = () => {
    if (fields.photoUrl && !fields.photoUrl.startsWith('blob:')) return fields.photoUrl;
    if (templateKey === 'template-05') return '/images/templates/traditional-south-indian/hero.jpg';
    if (templateKey === 'template-04') return '/images/templates/udaipur-palace-wedding-card.jpg';
    if (templateKey === 'birthday') return '/images/birthday/profile.jpg';
    if (templateKey === 'valentine') return '/images/valentine/valentine-preview-card.jpg';
    if (templateKey === 'template-01') return '/template-01/gallery-1.jpg';
    if (templateKey === 'template-02') return '/images/templates/arjun-sia-heritage-card.jpg';
    if (templateKey === 'template-06') return '/images/templates/lakeside-palace-card.webp';
    if (templateKey === 'template-07') return '/images/templates/mughal-archway-card.webp';
    if (templateKey === 'template-08') return '/images/templates/jaipur-royal-story-card.webp';
    if (templateKey === 'template-09') return '/images/templates/editorial-video-card-v3.webp';
    if (templateKey === 'template-10') return '/storybook-lotus-assets/02-couple.jpg';
    if (templateKey === 'template-11') return '/images/templates/sheesh-mahal-card.webp';
    if (templateKey === 'template-03') return '/template-03/couple.jpg';
    if (templateKey === 'date-planner') return '/images/date-planner/sunset-date.jpg';
    return '/images/birthday/profile.jpg';
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    focusPreviewSection('photo');

    try {
      setIsUploadingPhoto(true);
      setPhotoUploadError(null);
      setPhotoUploadSuccess(`Preparing & uploading "${file.name}"...`);

      const { uploadFile, previewDataUrl } = await prepareImageForStudio(file);
      if (previewDataUrl) {
        handleFieldChange('photoUrl', previewDataUrl);
        focusPreviewSection('photo');
      }

      const buildPhotoFormData = () => {
        const fd = new FormData();
        fd.append('file', uploadFile);
        return fd;
      };

      let res = await fetch('/api/upload/image', {
        method: 'POST',
        credentials: 'include',
        body: buildPhotoFormData(),
      });
      if (res.status === 401) {
        await fetch('/api/user/me', { credentials: 'include' }).catch(() => { });
        res = await fetch('/api/upload/image', {
          method: 'POST',
          credentials: 'include',
          body: buildPhotoFormData(),
        });
      }

      const data = await parseJsonSafely(res);
      if (!res.ok || !data?.success || !data?.url) {
        throw new Error(data?.error || 'Failed to upload image');
      }

      handleFieldChange('photoUrl', data.url);
      focusPreviewSection('photo');
      setPhotoUploadSuccess(`✓ Photo uploaded & framed successfully!`);
      setTimeout(() => setPhotoUploadSuccess(null), 5000);
    } catch (err: any) {
      console.error('Photo upload error:', err);
      setPhotoUploadError(err.message || 'Upload failed. Please upload a JPG, PNG, or WEBP under 10MB.');
      setTimeout(() => setPhotoUploadError(null), 5000);
    } finally {
      setIsUploadingPhoto(false);
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  const handleApplyCustomPhotoUrl = () => {
    if (!customPhotoUrlInput.trim()) return;
    handleFieldChange('photoUrl', customPhotoUrlInput.trim());
    focusPreviewSection('photo');
    setPhotoUploadSuccess(`✓ Photo URL applied!`);
    setTimeout(() => setPhotoUploadSuccess(null), 4000);
    setCustomPhotoUrlInput('');
  };

  const handleGenericImageUpload = async (
    fieldKey: string,
    file: File,
    eventIndex?: number,
    itemType: 'event' | 'story' | 'memory' | 'gallery' = 'event'
  ) => {
    if (!file) return;
    const progressKey = eventIndex !== undefined ? `${itemType}_${eventIndex}` : fieldKey;
    setGenericUploadProgress((prev) => ({ ...prev, [progressKey]: true }));

    const applyUploadedUrl = (url: string) => {
      if (eventIndex !== undefined) {
        if (itemType === 'event') {
          handleEventChange(eventIndex, 'photo', url);
          handleFieldChange(`evPhoto${eventIndex + 1}` as any, url);
          focusPreviewSection('event', {
            eventIndex,
            eventName: fields.events?.[eventIndex]?.name || '',
          });
        } else if (itemType === 'story') {
          handleStoryChange(eventIndex, 'image', url);
          handleFieldChange(`storyImg${eventIndex + 1}` as any, url);
          focusPreviewSection('story', { itemIndex: eventIndex });
        } else if (itemType === 'memory') {
          handleMemoryChange(eventIndex, 'image', url);
          handleFieldChange(`memPhoto${eventIndex + 1}` as any, url);
          focusPreviewSection('memory', { itemIndex: eventIndex });
        } else if (itemType === 'gallery') {
          handleFieldChange(`galleryImg${eventIndex + 1}` as any, url);
          focusPreviewSection('gallery', { itemIndex: eventIndex });
        }
      } else {
        handleFieldChange(fieldKey as any, url);
        focusPreviewSection(fieldKey);
      }
    };

    try {
      setPhotoUploadError(null);
      setPhotoUploadSuccess(`Uploading "${file.name}"...`);
      const { uploadFile, previewDataUrl } = await prepareImageForStudio(file);
      if (previewDataUrl) {
        applyUploadedUrl(previewDataUrl);
      }

      const buildFormData = () => {
        const fd = new FormData();
        fd.append('file', uploadFile);
        return fd;
      };
      let res = await fetch('/api/upload/image', {
        method: 'POST',
        credentials: 'include',
        body: buildFormData(),
      });
      if (res.status === 401) {
        await fetch('/api/user/me', { credentials: 'include' }).catch(() => { });
        res = await fetch('/api/upload/image', {
          method: 'POST',
          credentials: 'include',
          body: buildFormData(),
        });
      }
      const data = await parseJsonSafely(res);
      if (!res.ok || !data?.success || !data?.url) {
        throw new Error(data?.error || 'Failed to upload image');
      }
      applyUploadedUrl(data.url);
      setPhotoUploadSuccess(`✓ Photo updated successfully!`);
      setTimeout(() => setPhotoUploadSuccess(null), 4000);
    } catch (err: any) {
      console.error('Image upload error:', err);
      setPhotoUploadError(err.message || 'Upload failed');
      setTimeout(() => setPhotoUploadError(null), 4000);
    } finally {
      setGenericUploadProgress((prev) => ({ ...prev, [progressKey]: false }));
    }
  };

  // Handle Video OR Photo replacement for Editorial Video Invitation slots (template-09)
  const handleVideoOrPhotoUpload = async (
    fieldKey: 'heroVideoUrl' | 'programVideoUrl' | 'closingVideoUrl',
    file: File
  ) => {
    const focusMap = {
      heroVideoUrl: 'hero',
      programVideoUrl: 'program',
      closingVideoUrl: 'closing',
    } as const;
    const isVideoFile =
      file.type.startsWith('video/') || /\.(mp4|webm|mov|m4v)$/i.test(file.name);

    setGenericUploadProgress((prev) => ({ ...prev, [fieldKey]: true }));
    setPhotoUploadError(null);

    try {
      if (isVideoFile) {
        if (file.size > 40 * 1024 * 1024) {
          throw new Error('Video is larger than 40 MB. Please trim or compress it before uploading.');
        }
        // Instant zero-latency local preview in the Studio iframe while uploading to cloud/disk
        const localBlobUrl = URL.createObjectURL(file);
        handleFieldChange(fieldKey, localBlobUrl);
        focusPreviewSection(focusMap[fieldKey]);
        setPhotoUploadSuccess(`Uploading video "${file.name}"...`);

        const buildFd = () => {
          const fd = new FormData();
          fd.append('file', file);
          return fd;
        };
        let res = await fetch('/api/upload/video', {
          method: 'POST',
          credentials: 'include',
          body: buildFd(),
        });
        if (res.status === 401) {
          await fetch('/api/user/me', { credentials: 'include' }).catch(() => {});
          res = await fetch('/api/upload/video', {
            method: 'POST',
            credentials: 'include',
            body: buildFd(),
          });
        }
        const data = await parseJsonSafely(res);
        if (!res.ok || !data?.success || !data?.url) {
          throw new Error(data?.error || 'Failed to upload video');
        }
        handleFieldChange(fieldKey, data.url);
        focusPreviewSection(focusMap[fieldKey]);
        setPhotoUploadSuccess('✓ Video replaced & saved live!');
        setTimeout(() => setPhotoUploadSuccess(null), 4000);
      } else {
        // User picked a couple photo for a video slot — compress & upload via /api/upload/image
        setPhotoUploadSuccess(`Uploading photo "${file.name}"...`);
        const { uploadFile, previewDataUrl } = await prepareImageForStudio(file);
        if (previewDataUrl) {
          handleFieldChange(fieldKey, previewDataUrl);
          focusPreviewSection(focusMap[fieldKey]);
        }
        const buildFd = () => {
          const fd = new FormData();
          fd.append('file', uploadFile);
          return fd;
        };
        let res = await fetch('/api/upload/image', {
          method: 'POST',
          credentials: 'include',
          body: buildFd(),
        });
        if (res.status === 401) {
          await fetch('/api/user/me', { credentials: 'include' }).catch(() => {});
          res = await fetch('/api/upload/image', {
            method: 'POST',
            credentials: 'include',
            body: buildFd(),
          });
        }
        const data = await parseJsonSafely(res);
        if (!res.ok || !data?.success || !data?.url) {
          throw new Error(data?.error || 'Failed to upload photo');
        }
        handleFieldChange(fieldKey, data.url);
        focusPreviewSection(focusMap[fieldKey]);
        setPhotoUploadSuccess('✓ Background photo applied live!');
        setTimeout(() => setPhotoUploadSuccess(null), 4000);
      }
    } catch (err: any) {
      console.error('Video/photo upload error:', err);
      setPhotoUploadError(err.message || 'Upload failed');
      setTimeout(() => setPhotoUploadError(null), 5000);
    } finally {
      setGenericUploadProgress((prev) => ({ ...prev, [fieldKey]: false }));
    }
  };

  const handleManualSave = async () => {
    setIsDraftSaving(true);
    safeSessionSave(fields);
    postCustomUpdate(fields);
    await saveDraftToServer();
    if (isAppEmbedded && typeof window !== 'undefined' && (window as any).ReactNativeWebView) {
      (window as any).ReactNativeWebView.postMessage(
        JSON.stringify({
          type: 'YAM_APP_DRAFT_SYNC',
          payload: {
            templateId: liveTemplate.id || baseTemplate.id,
            title: `${fields.names || liveTemplate.title || baseTemplate.title} Invitation`,
            fields: buildCompactDraftFields(fields),
            design,
            customAudioUrl: fields.audioSource,
            customAudioTitle: fields.songTitle,
          },
        })
      );
    }
    setSaveBannerMessage('✓ Dates, photos and details saved & updated in preview!');
    setTimeout(() => setSaveBannerMessage(null), 5000);
  };

  /**
   * Persist current draft, sync it to cart, and navigate directly to Checkout (or Cart).
   * Inside the APK WebView (`embedded=app`), dispatches customized draft straight back to native Checkout/Cart.
   */
  const handleSaveAndContinue = async (destination: '/checkout' | '/cart' = '/checkout') => {
    setAddingToCart(true);
    const resolvedTemplate = {
      ...baseTemplate,
      ...liveTemplate,
      price: templatePrice,
      title: liveTemplate.title || baseTemplate.title,
    };
    const compactFields = buildCompactDraftFields(fields);

    if (isAppEmbedded && typeof window !== 'undefined' && (window as any).ReactNativeWebView) {
      try {
        (window as any).ReactNativeWebView.postMessage(
          JSON.stringify({
            type: 'YAM_APP_CHECKOUT',
            payload: {
              destination,
              template: resolvedTemplate,
              title: `${fields.names || resolvedTemplate.title} Invitation`,
              fields: compactFields,
              design,
              customAudioUrl: fields.audioSource,
              customAudioTitle: fields.songTitle,
            },
          })
        );
      } finally {
        setAddingToCart(false);
      }
      return;
    }

    const sp = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const cartItemId = sp?.get('cartItemId') || undefined;
    try {
      const savedDraftId = await saveDraftToServer('READY_TO_PUBLISH');
      addToCart(resolvedTemplate, fields, design, savedDraftId || draftId || undefined, cartItemId);
    } catch (e) {
      console.error('Error preparing invitation for checkout:', e);
      addToCart(resolvedTemplate, fields, design, draftId || undefined, cartItemId);
    } finally {
      setAddingToCart(false);
      router.push(destination);
    }
  };

  const renderSaveChangesBar = (helperNote: string) => (
    <div className="pt-4 border-t border-[#DFCDB0] md:sticky md:bottom-0 bg-[#FFFDF9]/95 backdrop-blur-md p-4 -mx-4 sm:-mx-6 -mb-4 sm:-mb-6 md:shadow-[0_-8px_25px_rgba(73,52,31,0.08)] z-20 space-y-2 rounded-b-xl md:rounded-none">
      <button
        type="button"
        onClick={handleManualSave}
        disabled={isDraftSaving}
        className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-[#8F6E3B] via-[#A77B35] to-[#7A5722] hover:from-[#7A5722] hover:to-[#8F6E3B] text-white font-serif font-bold text-sm tracking-wide shadow-lg shadow-[#A77B35]/25 flex items-center justify-center gap-2 transition-all transform active:scale-[0.99] cursor-pointer"
      >
        {saveBannerMessage ? (
          <>
            <Check className="w-4.5 h-4.5 text-emerald-300" />
            <span>{saveBannerMessage}</span>
          </>
        ) : isDraftSaving ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin text-white" />
            <span>Saving &amp; Updating...</span>
          </>
        ) : (
          <>
            <Save className="w-4 h-4 text-[#FFF2D4]" />
            <span>Save &amp; Apply Changes</span>
          </>
        )}
      </button>
      <div className="flex items-center justify-between text-[10.5px] text-[#8F6E3B]">
        <span>{helperNote}</span>
        <button
          type="button"
          onClick={() => setMobileView('preview')}
          className="md:hidden font-semibold underline text-[#8F6E3B] hover:text-[#5C4523] cursor-pointer"
        >
          View in Live Preview 📱
        </button>
      </div>
    </div>
  );

  const formatSeconds = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // Broadcast field updates to live preview iframe & sessionStorage
  const handleFieldChange = (key: keyof EditableFields, value: any) => {
    setHasUnsavedChanges(true);
    setFields((prev) => {
      const updated = { ...prev, [key]: value };
      safeSessionSave(updated);
      postCustomUpdate(updated);
      return updated;
    });
  };

  // Keep split first/second names, joiner, and language synchronized with full `names`
  const updateNamesAndJoiner = (patch: {
    firstName?: string;
    secondName?: string;
    nameJoiner?: string;
    cardLanguage?: string;
  }) => {
    setHasUnsavedChanges(true);
    setFields((prev) => {
      const [curFirst, curSecond] = splitNamesPair(prev.names);
      const nextFirst =
        patch.firstName !== undefined
          ? patch.firstName
          : prev.firstName !== undefined
            ? String(prev.firstName)
            : curFirst;
      const nextSecond =
        patch.secondName !== undefined
          ? patch.secondName
          : prev.secondName !== undefined
            ? String(prev.secondName)
            : curSecond;
      const nextJoiner =
        patch.nameJoiner !== undefined
          ? patch.nameJoiner
          : prev.nameJoiner !== undefined
            ? String(prev.nameJoiner)
            : '&';
      const nextLang = patch.cardLanguage ?? prev.cardLanguage ?? 'en';
      const joinDisplay = nextJoiner.trim() || '&';
      const combinedNames = [nextFirst.trim(), nextSecond.trim()]
        .filter(Boolean)
        .join(` ${joinDisplay} `);

      const updated: EditableFields = {
        ...prev,
        firstName: nextFirst,
        secondName: nextSecond,
        nameJoiner: nextJoiner,
        cardLanguage: nextLang,
        names: combinedNames || prev.names,
      };
      safeSessionSave(updated);
      postCustomUpdate(updated);
      return updated;
    });
  };

  // Handle updates to specific wedding event items
  const handleEventChange = (index: number, key: string, value: string) => {
    setHasUnsavedChanges(true);
    setFields((prev) => {
      const defaultEvs = baseTemplate.defaultFields.events || [
        { name: 'Haldi', icon: 'haldi', date: 'Friday, 12 February 2027', time: '10:00 AM', venue: 'Family home, Jaipur' },
        { name: 'Mehendi', icon: 'mehendi', date: 'Friday, 12 February 2027', time: '4:00 PM', venue: 'The courtyard, Jaipur' },
        { name: 'Sangeet', icon: 'sangeet', date: 'Friday, 12 February 2027', time: '8:00 PM', venue: 'Rooftop lawns, Jaipur' },
        { name: 'Wedding', icon: 'wedding', date: 'Saturday, 13 February 2027', time: '7:30 PM', venue: 'Rambagh Palace, Jaipur' },
        { name: 'Reception', icon: 'reception', date: 'Sunday, 14 February 2027', time: '8:00 PM', venue: 'Rambagh Palace, Jaipur' },
      ];
      const evList = prev.events && prev.events.length > 0 ? [...prev.events] : [...defaultEvs];
      if (!evList[index]) {
        evList[index] = { name: '', time: '', venue: '' };
      }
      evList[index] = { ...evList[index], [key]: value };
      const updated = { ...prev, events: evList };
      safeSessionSave(updated);
      postCustomUpdate(updated);
      return updated;
    });
  };

  // Add a new celebration function
  const handleAddEvent = () => {
    setHasUnsavedChanges(true);
    let addedIndex = 0;
    let addedName = '';
    setFields((prev) => {
      const defaultEvs = baseTemplate.defaultFields.events || [
        { name: 'Haldi', icon: 'haldi', date: 'Friday, 12 February 2027', time: '10:00 AM', venue: 'Family home, Jaipur' },
        { name: 'Mehendi', icon: 'mehendi', date: 'Friday, 12 February 2027', time: '4:00 PM', venue: 'The courtyard, Jaipur' },
        { name: 'Sangeet', icon: 'sangeet', date: 'Friday, 12 February 2027', time: '8:00 PM', venue: 'Rooftop lawns, Jaipur' },
        { name: 'Wedding', icon: 'wedding', date: 'Saturday, 13 February 2027', time: '7:30 PM', venue: 'Rambagh Palace, Jaipur' },
        { name: 'Reception', icon: 'reception', date: 'Sunday, 14 February 2027', time: '8:00 PM', venue: 'Rambagh Palace, Jaipur' },
      ];
      const evList = prev.events && prev.events.length > 0 ? [...prev.events] : [...defaultEvs];
      addedIndex = evList.length;
      addedName = `Function ${evList.length + 1}`;
      evList.push({
        name: addedName,
        date: prev.date || 'Saturday, 13 February 2027',
        time: '7:00 PM',
        venue: prev.venue || '',
      });
      const updated = { ...prev, events: evList };
      safeSessionSave(updated);
      postCustomUpdate(updated);
      return updated;
    });
    setTimeout(() => focusPreviewSection('event', { eventIndex: addedIndex, eventName: addedName }), 60);
  };

  // Remove a celebration function
  const handleRemoveEvent = (index: number) => {
    setHasUnsavedChanges(true);
    setFields((prev) => {
      const defaultEvs = baseTemplate.defaultFields.events || [];
      const evList = prev.events && prev.events.length > 0 ? [...prev.events] : [...defaultEvs];
      evList.splice(index, 1);
      const updated = { ...prev, events: evList };
      safeSessionSave(updated);
      postCustomUpdate(updated);
      return updated;
    });
  };

  // Handle Valentine story chapter changes
  const handleStoryChange = (index: number, key: string, value: string) => {
    setHasUnsavedChanges(true);
    setFields((prev) => {
      const defaultStory = baseTemplate.defaultFields.story || [
        { title: 'The Day We Met', date: '14 February 2024', description: 'A quiet café, an accidental glance across the room...' },
        { title: 'Our First Conversation', date: '20 February 2024', description: 'Three hours melted away in minutes...' },
        { title: 'Our First Road Trip', date: '18 June 2024', description: 'Driving up the misty hill roads with the windows down...' },
        { title: 'The Little Everyday Things', date: '12 November 2024', description: 'Midnight ice cream runs, cooking dinners together...' },
        { title: 'Today & All Our Tomorrows', date: prev.date || '14 February 2026', description: 'Standing right here, asking you the simplest question...' },
      ];
      const storyList = prev.story && prev.story.length > 0 ? [...prev.story] : [...defaultStory];
      if (!storyList[index]) storyList[index] = { title: '', date: '', description: '' };
      storyList[index] = { ...storyList[index], [key]: value };
      const updated = { ...prev, story: storyList };
      safeSessionSave(updated);
      postCustomUpdate(updated);
      return updated;
    });
  };

  // Handle Birthday memory item changes
  const handleMemoryChange = (index: number, key: string, value: string) => {
    setHasUnsavedChanges(true);
    setFields((prev) => {
      const defaultMemories = baseTemplate.defaultFields.memories || [
        { caption: "That spontaneous sunset walk where we couldn't stop laughing.", date: 'Spring Evening' },
        { caption: 'Coffee dates that turn into hours of heartfelt conversations.', date: 'Autumn Days' },
        { caption: 'Under fairy lights, celebrating how magical life can be with you.', date: 'December Magic' },
        { caption: "Here's to another year of dreams, joy, and unforgettable stories.", date: 'Golden Hour' },
      ];
      const memList = prev.memories && prev.memories.length > 0 ? [...prev.memories] : [...defaultMemories];
      if (!memList[index]) memList[index] = { caption: '', date: '' };
      memList[index] = { ...memList[index], [key]: value };
      const updated = { ...prev, memories: memList };
      safeSessionSave(updated);
      postCustomUpdate(updated);
      return updated;
    });
  };

  // Keep sessionStorage & iframe synced whenever fields load asynchronously (e.g. draftId/cartItemId)
  useEffect(() => {
    safeSessionSave(fields);
    postCustomUpdate(fields);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fields]);

  // Re-focus active section when switching to preview tab on mobile viewports
  useEffect(() => {
    if (mobileView === 'preview') {
      const t = setTimeout(() => {
        postCustomUpdate(fields);
        if (lastFocusRef.current) {
          focusPreviewSection(lastFocusRef.current.section, lastFocusRef.current);
        }
      }, 90);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mobileView]);

  const handleIframeLoad = () => {
    postCustomUpdate(fields);
    if (lastFocusRef.current) {
      focusPreviewSection(lastFocusRef.current.section, lastFocusRef.current);
    }
    setTimeout(() => {
      postCustomUpdate(fields);
      if (lastFocusRef.current) {
        focusPreviewSection(lastFocusRef.current.section, lastFocusRef.current);
      }
    }, 240);
  };

  // Initialize or retrieve active preview audio element
  const getOrInitAudio = (src: string, startSec = 0): HTMLAudioElement => {
    if (!audioPreviewRef.current) {
      const audio = new Audio(src);
      audio.volume = 0.7;
      audio.currentTime = startSec;
      audio.ontimeupdate = () => {
        if (audioPreviewRef.current) {
          const curTime = audioPreviewRef.current.currentTime;
          setAudioCurrentTime(curTime);
          const clipDur = Number(fields.audioClipDuration) || 0;
          const start = Number(fields.audioStartTime) || 0;
          if (clipDur > 0 && curTime >= start + clipDur) {
            audioPreviewRef.current.currentTime = start;
          }
        }
      };
      audio.onloadedmetadata = () => {
        if (audioPreviewRef.current && audioPreviewRef.current.duration) {
          setAudioDuration(audioPreviewRef.current.duration);
        }
      };
      audio.ondurationchange = () => {
        if (audioPreviewRef.current && audioPreviewRef.current.duration) {
          setAudioDuration(audioPreviewRef.current.duration);
        }
      };
      audio.onended = () => setIsPlayingAudio(false);
      audio.onerror = () => {
        setIsPlayingAudio(false);
        setAudioUploadError('Unable to stream this audio URL. Please ensure it is a direct audio link (.mp3, .wav, .m4a) with public access, or upload the file directly using Option 1.');
        setTimeout(() => setAudioUploadError(null), 8000);
      };
      audioPreviewRef.current = audio;
      return audio;
    }

    const cur = audioPreviewRef.current;
    const isSame = cur.src === src || cur.src.endsWith(src);
    if (!isSame) {
      cur.pause();
      cur.src = src;
      cur.currentTime = startSec;
      cur.onerror = () => {
        setIsPlayingAudio(false);
        setAudioUploadError('Unable to stream this audio URL. Please ensure it is a direct audio link (.mp3, .wav, .m4a) with public access, or upload the file directly using Option 1.');
        setTimeout(() => setAudioUploadError(null), 8000);
      };
      cur.load();
    }
    return cur;
  };

  // Change active song (from library or custom upload) & immediately play audio preview
  const handleSelectSong = (song: {
    title: string;
    source: string;
    artist?: string;
    movie?: string;
    number?: number;
    duration?: number;
  }) => {
    const displayTitle = song.movie ? `${song.title} (${song.movie})` : song.title;
    handleFieldChange('songTitle', displayTitle);
    handleFieldChange('audioSource', song.source);
    handleFieldChange('audioStartTime', 0);
    setAudioCurrentTime(0);
    if (song.duration) {
      setAudioDuration(song.duration);
    }

    const audio = getOrInitAudio(song.source, 0);
    audio.currentTime = 0;
    audio
      .play()
      .then(() => setIsPlayingAudio(true))
      .catch((err) => {
        console.warn('Audio play request failed or interrupted:', err);
      });
  };

  // Toggle play/pause for a specific song in the library
  const handleToggleSongPlay = (song: {
    title: string;
    source: string;
    artist?: string;
    movie?: string;
    number?: number;
    duration?: number;
  }) => {
    const displayTitle = song.movie ? `${song.title} (${song.movie})` : song.title;
    const isCurrent =
      fields.audioSource === song.source ||
      fields.songTitle === displayTitle ||
      fields.songTitle === song.title;

    if (isCurrent && isPlayingAudio) {
      if (audioPreviewRef.current) {
        audioPreviewRef.current.pause();
      }
      setIsPlayingAudio(false);
    } else {
      handleSelectSong(song);
    }
  };

  // Handle custom audio file upload (MP3/WAV/AAC/M4A) via real server route
  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploadingAudio(true);
      setAudioUploadError(null);
      setAudioUploadMessage(`Uploading "${file.name}"...`);

      const buildAudioFormData = () => {
        const fd = new FormData();
        fd.append('file', file);
        return fd;
      };

      let res = await fetch('/api/upload/audio', {
        method: 'POST',
        credentials: 'include',
        body: buildAudioFormData(),
      });
      if (res.status === 401) {
        await fetch('/api/user/me', { credentials: 'include' }).catch(() => { });
        res = await fetch('/api/upload/audio', {
          method: 'POST',
          credentials: 'include',
          body: buildAudioFormData(),
        });
      }

      const data = await parseJsonSafely(res);

      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Failed to upload audio');
      }

      setAudioUploadMessage(`✓ "${data.title}" uploaded successfully & playing!`);
      setTimeout(() => setAudioUploadMessage(null), 6000);

      handleSelectSong({
        title: data.title,
        source: data.url,
        artist: 'My Uploaded Song',
      });
    } catch (err: any) {
      console.error('Audio upload error:', err);
      setAudioUploadError(err.message || 'Upload failed. Please upload an MP3/WAV file under 25MB.');
      setTimeout(() => setAudioUploadError(null), 6000);
    } finally {
      setIsUploadingAudio(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Handle custom audio URL submit
  const handleCustomUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const rawUrl = customUrlInput.trim();
    if (!rawUrl) return;

    let formattedUrl = rawUrl;
    // Auto-prepend https:// if missing
    if (!/^https?:\/\//i.test(formattedUrl)) {
      formattedUrl = `https://${formattedUrl}`;
    }

    try {
      new URL(formattedUrl);
    } catch {
      setAudioUploadError('Please enter a valid URL (e.g. https://your-server.com/song.mp3)');
      setTimeout(() => setAudioUploadError(null), 5000);
      return;
    }

    // Detect YouTube URLs and provide immediate clear guidance
    if (/youtu\.?be/i.test(formattedUrl)) {
      setAudioUploadError('YouTube web page URLs cannot be streamed directly due to YouTube platform policies. Please upload your MP3 audio file using Option 1 above, or pick from our 110+ curated soundtracks.');
      setTimeout(() => setAudioUploadError(null), 8000);
      return;
    }

    // Convert Google Drive view links to direct streaming download link
    const gDriveMatch = formattedUrl.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (gDriveMatch && gDriveMatch[1]) {
      formattedUrl = `https://drive.google.com/uc?export=download&id=${gDriveMatch[1]}`;
    }

    // Convert Dropbox links to direct stream (raw=1)
    if (formattedUrl.includes('dropbox.com')) {
      formattedUrl = formattedUrl.replace('?dl=0', '?raw=1').replace('&dl=0', '&raw=1');
      if (!formattedUrl.includes('raw=1')) {
        formattedUrl += (formattedUrl.includes('?') ? '&' : '?') + 'raw=1';
      }
    }

    setAudioUploadError(null);
    let extractedName = 'Custom Web Audio';
    try {
      const parts = new URL(formattedUrl).pathname.split('/');
      const last = parts[parts.length - 1];
      if (last && last.includes('.')) {
        extractedName = decodeURIComponent(last.replace(/\.[^/.]+$/, ''));
      }
    } catch (e) { }

    setAudioUploadMessage(`✓ Direct audio link applied & playing!`);
    setTimeout(() => setAudioUploadMessage(null), 6000);

    handleSelectSong({
      title: extractedName,
      source: formattedUrl,
      artist: 'Custom Web Stream',
    });
    setCustomUrlInput('');
  };

  // Audio seek & live cropping
  const handleSeekAudio = (startSec: number) => {
    handleFieldChange('audioStartTime', startSec);
    setAudioCurrentTime(startSec);

    const audio = getOrInitAudio(fields.audioSource || '/audio/aaj-sajeya.mp3', startSec);
    audio.currentTime = startSec;
    if (!isPlayingAudio) {
      audio
        .play()
        .then(() => setIsPlayingAudio(true))
        .catch(() => { });
    }
  };

  const toggleAudioPreview = () => {
    const src = fields.audioSource || '/audio/aaj-sajeya.mp3';
    const startSec = Number(fields.audioStartTime) || 0;
    const audio = getOrInitAudio(src, startSec);

    if (isPlayingAudio) {
      audio.pause();
      setIsPlayingAudio(false);
    } else {
      audio
        .play()
        .then(() => setIsPlayingAudio(true))
        .catch((err) => console.warn('Audio play interrupted:', err));
    }
  };

  useEffect(() => {
    return () => {
      if (audioPreviewRef.current) {
        audioPreviewRef.current.pause();
        audioPreviewRef.current = null;
      }
    };
  }, []);

  const handleReset = () => {
    if (confirm('Are you sure you want to reset all customizations to default?')) {
      setFields({ ...baseTemplate.defaultFields });
      setDesign({ ...baseTemplate.designConfig });
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem(`ink_ivory_custom_${templateKey}`);
      }
    }
  };

  const handleAddToCartAndProceed = () => {
    addToCart(baseTemplate, fields, design);
    setIsSavedToCart(true);
    setTimeout(() => {
      router.push('/checkout');
    }, 400);
  };

  const handleSaveToCartOnly = () => {
    addToCart(baseTemplate, fields, design);
    setIsSavedToCart(true);
    setTimeout(() => {
      setIsSavedToCart(false);
    }, 2500);
  };

  // Build live preview URL based on templateKey (safe against large data: URIs)
  const buildPreviewUrl = (sourceFields: EditableFields) => {
    const safeUrl = (val?: string | null) =>
      val && typeof val === 'string' && !(val.startsWith('data:') && val.length > 1500) ? val : '';
    const safeHttpUrl = (val?: string | null) => {
      const clean = String(val || '').trim();
      return clean && /^https?:\/\//i.test(clean) ? clean : '';
    };
    const params = new URLSearchParams();
    params.set('mode', 'demo');
    params.set('view', 'phone');
    params.set('auto', 'false');
    if (sourceFields.firstName !== undefined) params.set('firstName', String(sourceFields.firstName));
    if (sourceFields.secondName !== undefined) params.set('secondName', String(sourceFields.secondName));
    if (sourceFields.nameJoiner !== undefined) params.set('nameJoiner', String(sourceFields.nameJoiner));
    if (sourceFields.cardLanguage) params.set('cardLanguage', String(sourceFields.cardLanguage));
    if (sourceFields.cardLanguage) params.set('cardLanguage', String(sourceFields.cardLanguage));
    if (photoConfig.hasHeroPhoto) {
      const safeMainPhoto = safeUrl(sourceFields.photoUrl);
      if (safeMainPhoto) params.set('photoUrl', safeMainPhoto);
      if (sourceFields.photoPositionY !== undefined) {
        params.set('photoPosY', String(sourceFields.photoPositionY));
        params.set('photoPositionY', String(sourceFields.photoPositionY));
      }
      if (sourceFields.photoPositionX !== undefined) {
        params.set('photoPosX', String(sourceFields.photoPositionX));
        params.set('photoPositionX', String(sourceFields.photoPositionX));
      }
      if (sourceFields.photoFit) params.set('photoFit', sourceFields.photoFit);
      if (sourceFields.photoScale !== undefined) params.set('photoScale', String(sourceFields.photoScale));
    }

    if (templateKey === 'valentine') {
      params.set('names', sourceFields.names || 'Aarav & Riya');
      params.set('headline', sourceFields.headline || 'Will You Be My Valentine?');
      params.set('date', sourceFields.date || '14 February 2026');
      if (sourceFields.venue) params.set('venue', sourceFields.venue);
      params.set('message', sourceFields.message || '');
      if (sourceFields.letterMessage) params.set('letterMessage', sourceFields.letterMessage);
      params.set('audioSource', sourceFields.audioSource || '/audio/mangal-rang.mp3');
      if (sourceFields.audioStartTime) params.set('audioStart', String(sourceFields.audioStartTime));
      return `/valentine?${params.toString()}`;
    }

    if (templateKey === 'birthday') {
      params.set('names', sourceFields.names || 'Ananya & Kabir');
      params.set('heading', sourceFields.headline || 'Birthday');
      params.set('date', sourceFields.date || 'Saturday, 14 November 2026');
      if (sourceFields.time) params.set('time', sourceFields.time);
      if (sourceFields.venue) params.set('venue', sourceFields.venue);
      if (sourceFields.city) params.set('city', sourceFields.city);
      params.set('message', sourceFields.message || 'To the one who makes life more special, may your day be as beautiful, kind and happy as you are.');
      if (sourceFields.letterMessage) params.set('letterMessage', sourceFields.letterMessage);
      params.set('audioSource', sourceFields.audioSource || '/audio/happy-birthday.mp3');
      if (sourceFields.audioStartTime) params.set('audioStart', String(sourceFields.audioStartTime));
      return `/birthday?${params.toString()}`;
    }

    if (templateKey === 'date-planner') {
      const [splitR, splitS] = splitNamesPair(sourceFields.names, 'Riya', 'Aarav');
      const recipient =
        sourceFields.firstName !== undefined ? String(sourceFields.firstName) : String(splitR || 'Riya');
      const sender =
        sourceFields.secondName !== undefined
          ? String(sourceFields.secondName)
          : String(
            splitS ||
            (sourceFields.host ? sourceFields.host.replace(/^Planned with love by\s*/i, '').trim() : 'Aarav')
          );
      params.set('recipient', recipient);
      params.set('sender', sender);
      params.set('heading', sourceFields.headline || 'Our Perfect Date ♡');
      params.set('date', sourceFields.date || 'Saturday, 14 February 2026');
      if (sourceFields.time) params.set('time', sourceFields.time);
      if (sourceFields.venue) params.set('venue', sourceFields.venue);
      params.set('description', sourceFields.message || "Tell me what you'd love most, and I'll plan every detail for an unforgettable time together.");
      params.set('eyebrow', sourceFields.eyebrow || "LET'S PLAN");
      const safeVenuePhoto = safeUrl(sourceFields.venuePhoto);
      if (safeVenuePhoto) params.set('venuePhoto', safeVenuePhoto);
      if (sourceFields.audioSource) params.set('songUrl', sourceFields.audioSource);
      params.set('skipOpening', 'true');
      return `/date-planner?${params.toString()}`;
    }

    if (templateKey === 'template-11') {
      if (sourceFields.firstName) params.set('firstName', sourceFields.firstName);
      if (sourceFields.secondName) params.set('secondName', sourceFields.secondName);
      if (sourceFields.nameJoiner) params.set('nameJoiner', sourceFields.nameJoiner);
      if (sourceFields.cardLanguage) params.set('cardLanguage', sourceFields.cardLanguage);
      params.set('names', sourceFields.names || 'Aarav & Meera');
      params.set('date', sourceFields.date || 'Saturday, 21 November 2026');
      if (sourceFields.time) params.set('time', sourceFields.time);
      params.set('venue', sourceFields.venue || 'The Sheesh Mahal Pavilion');
      params.set('city', sourceFields.city || 'Udaipur, Rajasthan');
      if (safeHttpUrl(sourceFields.mapUrl)) params.set('mapUrl', safeHttpUrl(sourceFields.mapUrl));
      if (sourceFields.eyebrow !== undefined) params.set('eyebrow', sourceFields.eyebrow);
      if (sourceFields.headline !== undefined) params.set('headline', sourceFields.headline);
      if (sourceFields.sacredInvocation !== undefined) params.set('sacredInvocation', sourceFields.sacredInvocation);
      if (sourceFields.requestLine !== undefined) params.set('requestLine', sourceFields.requestLine);
      if (sourceFields.brideParents !== undefined) params.set('brideParents', sourceFields.brideParents);
      if (sourceFields.groomParents !== undefined) params.set('groomParents', sourceFields.groomParents);
      if (sourceFields.host !== undefined) params.set('host', sourceFields.host);
      if (sourceFields.eldersBlessing !== undefined) params.set('eldersBlessing', sourceFields.eldersBlessing);
      if (sourceFields.littleOnes !== undefined) params.set('littleOnes', sourceFields.littleOnes);
      if (sourceFields.eventsHeading !== undefined) params.set('eventsHeading', sourceFields.eventsHeading);
      if (sourceFields.message !== undefined) params.set('message', sourceFields.message);
      if (sourceFields.storyTitle1) params.set('storyTitle1', sourceFields.storyTitle1);
      if (sourceFields.storyDesc1) params.set('storyDesc1', sourceFields.storyDesc1);
      if (sourceFields.storyTitle2) params.set('storyTitle2', sourceFields.storyTitle2);
      if (sourceFields.storyDesc2) params.set('storyDesc2', sourceFields.storyDesc2);
      if (sourceFields.storyTitle3) params.set('storyTitle3', sourceFields.storyTitle3);
      if (sourceFields.storyDesc3) params.set('storyDesc3', sourceFields.storyDesc3);
      for (let i = 1; i <= 4; i++) {
        const gImg = safeUrl((sourceFields as any)[`galleryImg${i}`]);
        if (gImg) params.set(`galleryImg${i}`, gImg);
        const gCap = (sourceFields as any)[`galleryCaption${i}`];
        if (gCap) params.set(`galleryCaption${i}`, String(gCap));
      }
      if (safeUrl(sourceFields.venuePhoto)) params.set('venuePhoto', safeUrl(sourceFields.venuePhoto));
      if (sourceFields.travelLine1) params.set('travelLine1', sourceFields.travelLine1);
      if (sourceFields.travelLine2) params.set('travelLine2', sourceFields.travelLine2);
      if (sourceFields.stayTitle) params.set('stayTitle', sourceFields.stayTitle);
      if (sourceFields.stayInfo) params.set('stayInfo', sourceFields.stayInfo);
      if (safeUrl(sourceFields.dressPhoto)) params.set('dressPhoto', safeUrl(sourceFields.dressPhoto));
      if (sourceFields.dressIntro) params.set('dressIntro', sourceFields.dressIntro);
      if (sourceFields.dress1Title) params.set('dress1Title', sourceFields.dress1Title);
      if (sourceFields.dress1Note) params.set('dress1Note', sourceFields.dress1Note);
      if (sourceFields.dress2Title) params.set('dress2Title', sourceFields.dress2Title);
      if (sourceFields.dress2Note) params.set('dress2Note', sourceFields.dress2Note);
      if (sourceFields.dress3Title) params.set('dress3Title', sourceFields.dress3Title);
      if (sourceFields.dress3Note) params.set('dress3Note', sourceFields.dress3Note);
      if (sourceFields.songTitle) params.set('songTitle', sourceFields.songTitle);
      if (sourceFields.songSubtitle) params.set('songSubtitle', sourceFields.songSubtitle);
      if (safeUrl(sourceFields.songCoverPhoto)) params.set('songCoverPhoto', safeUrl(sourceFields.songCoverPhoto));
      if (sourceFields.closingHeading !== undefined) params.set('closingHeading', sourceFields.closingHeading);
      if (sourceFields.closingNote !== undefined) params.set('closingNote', sourceFields.closingNote);
      if (sourceFields.rsvp !== undefined) params.set('rsvp', sourceFields.rsvp);
      if (Array.isArray(sourceFields.events)) {
        try {
          params.set(
            'eventsJson',
            JSON.stringify(
              sourceFields.events.map((ev: any, idx: number) => {
                const evPhoto = safeUrl(ev?.photo || (sourceFields as any)[`evPhoto${idx + 1}`]);
                return {
                  name: ev?.name || '',
                  icon: ev?.icon || '',
                  date: ev?.date || '',
                  time: ev?.time || '',
                  venue: ev?.venue || '',
                  ...(evPhoto ? { photo: evPhoto } : {}),
                };
              })
            )
          );
        } catch {}
      }
      if (sourceFields.weddingDate) params.set('weddingDate', sourceFields.weddingDate);
      params.set('audioSource', sourceFields.audioSource || '/audio/mangal-rang.mp3');
      if (sourceFields.audioStartTime !== undefined) params.set('audioStart', String(sourceFields.audioStartTime));
      if (sourceFields.audioClipDuration !== undefined) params.set('audioDuration', String(sourceFields.audioClipDuration));
      return `/template-11?${params.toString()}`;
    }

    if (templateKey === 'template-10') {
      if (sourceFields.firstName) params.set('firstName', sourceFields.firstName);
      if (sourceFields.secondName) params.set('secondName', sourceFields.secondName);
      if (sourceFields.nameJoiner) params.set('nameJoiner', sourceFields.nameJoiner);
      if (sourceFields.cardLanguage) params.set('cardLanguage', sourceFields.cardLanguage);
      params.set('names', sourceFields.names || 'Rahul & Soniya');
      if (sourceFields.eyebrow !== undefined) params.set('eyebrow', sourceFields.eyebrow);
      if (sourceFields.groomParents !== undefined) params.set('groomParents', sourceFields.groomParents);
      if (sourceFields.brideParents !== undefined) params.set('brideParents', sourceFields.brideParents);
      if (sourceFields.date) params.set('date', sourceFields.date);
      if (sourceFields.time) params.set('time', sourceFields.time);
      if (sourceFields.venue) params.set('venue', sourceFields.venue);
      if (sourceFields.city) params.set('city', sourceFields.city);
      if (sourceFields.closingHeading !== undefined) params.set('closingHeading', sourceFields.closingHeading);
      if (sourceFields.closingNote !== undefined) params.set('closingNote', sourceFields.closingNote);
      if (safeUrl(sourceFields.sceneImg1)) params.set('sceneImg1', safeUrl(sourceFields.sceneImg1));
      if (safeUrl(sourceFields.sceneImg2)) params.set('sceneImg2', safeUrl(sourceFields.sceneImg2));
      if (safeUrl(sourceFields.sceneImg9)) params.set('sceneImg9', safeUrl(sourceFields.sceneImg9));
      if (Array.isArray(sourceFields.events)) {
        try {
          params.set(
            'eventsJson',
            JSON.stringify(
              sourceFields.events.map((ev: any) => ({
                name: ev?.name || '',
                icon: ev?.icon || '',
                date: ev?.date || '',
                time: ev?.time || '',
                venue: ev?.venue || '',
                ...(safeUrl(ev?.photo) ? { photo: safeUrl(ev?.photo) } : {}),
              }))
            )
          );
        } catch {}
        sourceFields.events.forEach((ev: any, idx: number) => {
          const evP = safeUrl(sourceFields[`evPhoto${idx + 1}`] || ev?.photo);
          if (evP) params.set(`evPhoto${idx + 1}`, evP);
        });
      }
      params.set('audioSource', sourceFields.audioSource || '/audio/din-shagna-da.mp3');
      if (sourceFields.songTitle) params.set('songTitle', sourceFields.songTitle);
      if (sourceFields.audioStartTime !== undefined) params.set('audioStart', String(sourceFields.audioStartTime));
      if (sourceFields.audioClipDuration !== undefined) params.set('audioDuration', String(sourceFields.audioClipDuration));
      return `/template-10?${params.toString()}`;
    }

    if (templateKey === 'template-09') {
      if (sourceFields.firstName) params.set('firstName', sourceFields.firstName);
      if (sourceFields.secondName) params.set('secondName', sourceFields.secondName);
      if (sourceFields.nameJoiner) params.set('nameJoiner', sourceFields.nameJoiner);
      params.set('names', sourceFields.names || 'Rachelle and Michael');
      params.set('date', sourceFields.date || 'Saturday, 22 July 2026');
      if (sourceFields.time) params.set('time', sourceFields.time);
      if (sourceFields.venue) params.set('venue', sourceFields.venue);
      if (sourceFields.city) params.set('city', sourceFields.city);
      if (safeHttpUrl(sourceFields.mapUrl)) params.set('mapUrl', safeHttpUrl(sourceFields.mapUrl));
      if (sourceFields.eyebrow !== undefined) params.set('eyebrow', sourceFields.eyebrow);
      if (sourceFields.requestLine !== undefined) params.set('requestLine', sourceFields.requestLine);
      if (sourceFields.eventsHeading !== undefined) params.set('eventsHeading', sourceFields.eventsHeading);
      if (sourceFields.detailsHeading !== undefined) params.set('detailsHeading', sourceFields.detailsHeading);
      if (sourceFields.detail1Title !== undefined) params.set('detail1Title', sourceFields.detail1Title);
      if (sourceFields.detail1Body !== undefined) params.set('detail1Body', sourceFields.detail1Body);
      if (sourceFields.detail2Title !== undefined) params.set('detail2Title', sourceFields.detail2Title);
      if (sourceFields.detail2Body !== undefined) params.set('detail2Body', sourceFields.detail2Body);
      if (sourceFields.detail3Title !== undefined) params.set('detail3Title', sourceFields.detail3Title);
      if (sourceFields.detail3Body !== undefined) params.set('detail3Body', sourceFields.detail3Body);
      if (sourceFields.rsvpPrefix !== undefined) params.set('rsvpPrefix', sourceFields.rsvpPrefix);
      if (sourceFields.rsvpDeadline !== undefined) params.set('rsvpDeadline', sourceFields.rsvpDeadline);
      if (sourceFields.rsvp !== undefined) params.set('rsvp', sourceFields.rsvp);
      if (sourceFields.closingNote !== undefined) params.set('closingNote', sourceFields.closingNote);
      if (safeUrl(sourceFields.heroVideoUrl)) params.set('heroVideoUrl', safeUrl(sourceFields.heroVideoUrl));
      if (safeUrl(sourceFields.programVideoUrl)) params.set('programVideoUrl', safeUrl(sourceFields.programVideoUrl));
      if (safeUrl(sourceFields.closingVideoUrl)) params.set('closingVideoUrl', safeUrl(sourceFields.closingVideoUrl));
      if (Array.isArray(sourceFields.events)) {
        try {
          params.set(
            'eventsJson',
            JSON.stringify(
              sourceFields.events.map((ev: any) => ({
                name: ev?.name || '',
                icon: ev?.icon || '',
                date: ev?.date || '',
                time: ev?.time || '',
                venue: ev?.venue || '',
              }))
            )
          );
        } catch {}
      }
      params.set('audioSource', sourceFields.audioSource || '/audio/leja-instrumental.mp3');
      if (sourceFields.audioStartTime !== undefined) params.set('audioStart', String(sourceFields.audioStartTime));
      if (sourceFields.audioClipDuration !== undefined) params.set('audioDuration', String(sourceFields.audioClipDuration));
      return `/template-09?${params.toString()}`;
    }

    if (templateKey === 'template-08') {
      if (sourceFields.firstName) params.set('firstName', sourceFields.firstName);
      if (sourceFields.secondName) params.set('secondName', sourceFields.secondName);
      if (sourceFields.nameJoiner) params.set('nameJoiner', sourceFields.nameJoiner);
      if (sourceFields.cardLanguage) params.set('cardLanguage', sourceFields.cardLanguage);
      params.set('names', sourceFields.names || 'Kunwari Shreya Kanwar & Kunwar Jay Pratap Chandel');
      params.set('date', sourceFields.date || '17 July 2026');
      if (sourceFields.time) params.set('time', sourceFields.time);
      params.set('venue', sourceFields.venue || 'Jai Mahal Palace');
      params.set('city', sourceFields.city || 'Jaipur');
      if (safeHttpUrl(sourceFields.mapUrl)) params.set('mapUrl', safeHttpUrl(sourceFields.mapUrl));
      if (sourceFields.eyebrow !== undefined) params.set('eyebrow', sourceFields.eyebrow);
      if (sourceFields.headline) params.set('headline', sourceFields.headline);
      if (sourceFields.brideParents !== undefined) params.set('brideParents', sourceFields.brideParents);
      if (sourceFields.groomParents !== undefined) params.set('groomParents', sourceFields.groomParents);
      if (sourceFields.host) params.set('host', sourceFields.host);
      if (sourceFields.message) params.set('message', sourceFields.message);
      if (sourceFields.closingHeading) params.set('closingHeading', sourceFields.closingHeading);
      if (sourceFields.closingNote) params.set('closingNote', sourceFields.closingNote);
      if (sourceFields.rsvp) params.set('rsvp', sourceFields.rsvp);
      if (safeUrl(sourceFields.groomPhotoUrl)) params.set('groomPhotoUrl', safeUrl(sourceFields.groomPhotoUrl));
      if (safeUrl(sourceFields.bridePhotoUrl)) params.set('bridePhotoUrl', safeUrl(sourceFields.bridePhotoUrl));
      if (sourceFields.groomPhotoPositionX !== undefined) params.set('groomPhotoPositionX', String(sourceFields.groomPhotoPositionX));
      if (sourceFields.groomPhotoPositionY !== undefined) params.set('groomPhotoPositionY', String(sourceFields.groomPhotoPositionY));
      if (sourceFields.groomPhotoScale !== undefined) params.set('groomPhotoScale', String(sourceFields.groomPhotoScale));
      if (sourceFields.bridePhotoPositionX !== undefined) params.set('bridePhotoPositionX', String(sourceFields.bridePhotoPositionX));
      if (sourceFields.bridePhotoPositionY !== undefined) params.set('bridePhotoPositionY', String(sourceFields.bridePhotoPositionY));
      if (sourceFields.bridePhotoScale !== undefined) params.set('bridePhotoScale', String(sourceFields.bridePhotoScale));
      if (sourceFields.weddingDate) params.set('weddingDate', sourceFields.weddingDate);
      params.set('audioSource', sourceFields.audioSource || '/audio/alfaaz.mp3');
      if (sourceFields.audioStartTime !== undefined) params.set('audioStart', String(sourceFields.audioStartTime));
      if (sourceFields.audioClipDuration !== undefined) params.set('audioDuration', String(sourceFields.audioClipDuration));
      return `/template-08?${params.toString()}`;
    }

    if (templateKey === 'template-07') {
      if (sourceFields.firstName) params.set('firstName', sourceFields.firstName);
      if (sourceFields.secondName) params.set('secondName', sourceFields.secondName);
      if (sourceFields.nameJoiner) params.set('nameJoiner', sourceFields.nameJoiner);
      if (sourceFields.cardLanguage) params.set('cardLanguage', sourceFields.cardLanguage);
      params.set('names', sourceFields.names || 'Shanaya Arshad & Faran Suhail');
      params.set('date', sourceFields.date || 'Wednesday, 27 January 2027');
      if (sourceFields.time) params.set('time', sourceFields.time);
      if (sourceFields.venueLabel !== undefined) params.set('venueLabel', sourceFields.venueLabel);
      params.set('venue', sourceFields.venue || 'Al Zahiya Wedding Hall');
      params.set('city', sourceFields.city || 'Dubai');
      if (safeHttpUrl(sourceFields.mapUrl)) params.set('mapUrl', safeHttpUrl(sourceFields.mapUrl));
      if (sourceFields.eyebrow !== undefined) params.set('eyebrow', sourceFields.eyebrow);
      if (sourceFields.requestLine !== undefined) params.set('requestLine', sourceFields.requestLine);
      if (sourceFields.headline !== undefined) params.set('headline', sourceFields.headline);
      if (sourceFields.introLine !== undefined) params.set('introLine', sourceFields.introLine);
      if (sourceFields.eventsHeading !== undefined) params.set('eventsHeading', sourceFields.eventsHeading);
      if (sourceFields.brideParents !== undefined) params.set('brideParents', sourceFields.brideParents);
      if (sourceFields.groomParents !== undefined) params.set('groomParents', sourceFields.groomParents);
      if (Array.isArray(sourceFields.events)) {
        try {
          params.set(
            'eventsJson',
            JSON.stringify(
              sourceFields.events.map((ev: any) => ({
                name: ev?.name || '',
                icon: ev?.icon || '',
                date: ev?.date || '',
                time: ev?.time || '',
                venue: ev?.venue || '',
              }))
            )
          );
        } catch {}
      }
      if (sourceFields.weddingDate) params.set('weddingDate', sourceFields.weddingDate);
      params.set('audioSource', sourceFields.audioSource || '/audio/taaj-instrumental.mp3');
      if (sourceFields.audioStartTime !== undefined) params.set('audioStart', String(sourceFields.audioStartTime));
      if (sourceFields.audioClipDuration !== undefined) params.set('audioDuration', String(sourceFields.audioClipDuration));
      return `/template-07?${params.toString()}`;
    }

    if (templateKey === 'template-06') {
      if (sourceFields.firstName) params.set('firstName', sourceFields.firstName);
      if (sourceFields.secondName) params.set('secondName', sourceFields.secondName);
      if (sourceFields.nameJoiner) params.set('nameJoiner', sourceFields.nameJoiner);
      if (sourceFields.cardLanguage) params.set('cardLanguage', sourceFields.cardLanguage);
      params.set('names', sourceFields.names || 'Raghav & Ananya');
      params.set('date', sourceFields.date || 'Saturday, 13 February 2027');
      if (sourceFields.time) params.set('time', sourceFields.time);
      params.set('venue', sourceFields.venue || 'Taj Lake Palace, Udaipur');
      params.set('city', sourceFields.city || 'Udaipur, Rajasthan');
      if (safeHttpUrl(sourceFields.mapUrl)) params.set('mapUrl', safeHttpUrl(sourceFields.mapUrl));
      if (sourceFields.eyebrow) params.set('eyebrow', sourceFields.eyebrow);
      if (sourceFields.headline) params.set('headline', sourceFields.headline);
      if (sourceFields.eldersBlessing) params.set('eldersBlessing', sourceFields.eldersBlessing);
      if (sourceFields.groomParents) params.set('groomParents', sourceFields.groomParents);
      if (sourceFields.brideParents) params.set('brideParents', sourceFields.brideParents);
      if (sourceFields.lovingMemory) params.set('lovingMemory', sourceFields.lovingMemory);
      if (sourceFields.host) params.set('host', sourceFields.host);
      if (sourceFields.littleOnes) params.set('littleOnes', sourceFields.littleOnes);
      if (sourceFields.message) params.set('message', sourceFields.message);
      if (sourceFields.closingHeading) params.set('closingHeading', sourceFields.closingHeading);
      if (sourceFields.closingNote) params.set('closingNote', sourceFields.closingNote);
      if (sourceFields.rsvp) params.set('rsvp', sourceFields.rsvp);
      if (safeUrl(sourceFields.groomPhotoUrl)) params.set('groomPhotoUrl', safeUrl(sourceFields.groomPhotoUrl));
      if (safeUrl(sourceFields.bridePhotoUrl)) params.set('bridePhotoUrl', safeUrl(sourceFields.bridePhotoUrl));
      if (sourceFields.groomPhotoPositionX !== undefined) params.set('groomPhotoPositionX', String(sourceFields.groomPhotoPositionX));
      if (sourceFields.groomPhotoPositionY !== undefined) params.set('groomPhotoPositionY', String(sourceFields.groomPhotoPositionY));
      if (sourceFields.groomPhotoScale !== undefined) params.set('groomPhotoScale', String(sourceFields.groomPhotoScale));
      if (sourceFields.bridePhotoPositionX !== undefined) params.set('bridePhotoPositionX', String(sourceFields.bridePhotoPositionX));
      if (sourceFields.bridePhotoPositionY !== undefined) params.set('bridePhotoPositionY', String(sourceFields.bridePhotoPositionY));
      if (sourceFields.bridePhotoScale !== undefined) params.set('bridePhotoScale', String(sourceFields.bridePhotoScale));
      if (sourceFields.weddingDate) params.set('weddingDate', sourceFields.weddingDate);
      params.set('audioSource', sourceFields.audioSource || '/audio/tum-prem-ho.mp3');
      if (sourceFields.audioStartTime !== undefined) params.set('audioStart', String(sourceFields.audioStartTime));
      if (sourceFields.audioClipDuration !== undefined) params.set('audioDuration', String(sourceFields.audioClipDuration));
      return `/template-06?${params.toString()}`;
    }

    if (templateKey === 'template-05') {
      if (sourceFields.firstName) params.set('firstName', sourceFields.firstName);
      if (sourceFields.secondName) params.set('secondName', sourceFields.secondName);
      if (sourceFields.nameJoiner) params.set('nameJoiner', sourceFields.nameJoiner);
      params.set('names', sourceFields.names || 'Arun Kumar & Meenakshi Priya');
      params.set('date', sourceFields.date || '25 – 26 January 2027');
      if (sourceFields.time) params.set('time', sourceFields.time);
      params.set('venue', sourceFields.venue || 'AVM Rajeswari Kalyana Mandapam');
      params.set('city', sourceFields.city || 'Chennai, Tamil Nadu');
      if (sourceFields.venueAddress) params.set('venueAddress', sourceFields.venueAddress);
      if (sourceFields.stayInfo) params.set('stayInfo', sourceFields.stayInfo);
      if (safeHttpUrl(sourceFields.mapUrl)) params.set('mapUrl', safeHttpUrl(sourceFields.mapUrl));
      if (sourceFields.host) {
        params.set('host', sourceFields.host);
        params.set('family', sourceFields.host);
      }
      if (sourceFields.message) params.set('message', sourceFields.message);
      if (sourceFields.rsvp) params.set('rsvp', sourceFields.rsvp);
      if (sourceFields.brideParents) params.set('brideParents', sourceFields.brideParents);
      if (sourceFields.groomParents) params.set('groomParents', sourceFields.groomParents);
      if (sourceFields.eyebrow) params.set('eyebrow', sourceFields.eyebrow);
      if (sourceFields.tamilBlessing) params.set('tamilBlessing', sourceFields.tamilBlessing);
      if (sourceFields.tamilTagline) params.set('tamilTagline', sourceFields.tamilTagline);
      if (sourceFields.closingBlessing) params.set('closingBlessing', sourceFields.closingBlessing);
      params.set('photoUrl', safeUrl(sourceFields.photoUrl) || '/images/templates/traditional-south-indian/hero.jpg');
      if (safeUrl(sourceFields.ringsPhoto)) params.set('ringsPhoto', safeUrl(sourceFields.ringsPhoto));
      if (safeUrl(sourceFields.venuePhoto)) params.set('venuePhoto', safeUrl(sourceFields.venuePhoto));
      if (safeUrl(sourceFields.endPhoto)) params.set('endPhoto', safeUrl(sourceFields.endPhoto));
      params.set('audioSource', sourceFields.audioSource || '/audio/kaafi-hai-na.mp3');
      if (sourceFields.audioStartTime !== undefined) params.set('audioStart', String(sourceFields.audioStartTime));
      if (sourceFields.audioClipDuration !== undefined) params.set('audioDuration', String(sourceFields.audioClipDuration));
      for (let i = 1; i <= 5; i++) {
        if (safeUrl(sourceFields[`storyImg${i}`])) params.set(`storyImg${i}`, safeUrl(sourceFields[`storyImg${i}`]));
        if (sourceFields[`storyTitle${i}`]) params.set(`storyTitle${i}`, sourceFields[`storyTitle${i}`]);
        if (sourceFields[`storySub${i}`]) params.set(`storySub${i}`, sourceFields[`storySub${i}`]);
        if (sourceFields[`storyDesc${i}`]) params.set(`storyDesc${i}`, sourceFields[`storyDesc${i}`]);
      }
      for (let i = 1; i <= 8; i++) {
        const evP = safeUrl(sourceFields[`evPhoto${i}`] || sourceFields.events?.[i - 1]?.photo);
        if (evP) params.set(`evPhoto${i}`, evP);
      }
      return `/template-05?${params.toString()}`;
    }

    if (templateKey === 'template-04') {
      const [bride, groom] = splitNamesPair(sourceFields.names, 'Tara', 'Kabir');
      params.set('names', sourceFields.names || 'Tara & Kabir');
      params.set('groom', sourceFields.secondName !== undefined ? String(sourceFields.secondName) : String(groom || 'Kabir'));
      params.set('bride', sourceFields.firstName !== undefined ? String(sourceFields.firstName) : String(bride || 'Tara'));
      if (sourceFields.groomParents) params.set('groomParents', sourceFields.groomParents);
      if (sourceFields.brideParents) params.set('brideParents', sourceFields.brideParents);
      if (sourceFields.host) {
        params.set('family', sourceFields.host);
        params.set('host', sourceFields.host);
      }
      if (sourceFields.message) params.set('message', sourceFields.message);
      params.set('date', sourceFields.date || 'Saturday, 13 March 2027');
      if (sourceFields.time) params.set('time', sourceFields.time);
      params.set('venue', sourceFields.venue || 'The Grand Mahal, City Palace Road, Udaipur');
      params.set('city', sourceFields.city || 'Udaipur, Rajasthan');
      if (sourceFields.rsvp) {
        params.set('whatsapp', sourceFields.rsvp);
        params.set('rsvp', sourceFields.rsvp);
      }
      params.set('audioSource', sourceFields.audioSource || '/audio/mangal-rang.mp3');
      if (sourceFields.audioStartTime) params.set('audioStart', String(sourceFields.audioStartTime));
      return `/template-04?${params.toString()}`;
    }

    if (templateKey === 'template-03') {
      if (sourceFields.firstName) params.set('firstName', sourceFields.firstName);
      if (sourceFields.secondName) params.set('secondName', sourceFields.secondName);
      if (sourceFields.nameJoiner) params.set('nameJoiner', sourceFields.nameJoiner);
      params.set('names', sourceFields.names || 'Karthik & Meenakshi');
      params.set('date', sourceFields.date || 'Sunday, 14 February 2027');
      if (sourceFields.time) params.set('time', sourceFields.time);
      params.set('venue', sourceFields.venue || 'Sri Meenakshi Sundareswarar Kalyana Mandapam, Madurai');
      params.set('city', sourceFields.city || 'Madurai, Tamil Nadu');
      if (sourceFields.host) {
        params.set('family', sourceFields.host);
        params.set('host', sourceFields.host);
      }
      if (sourceFields.brideParents) params.set('brideParents', sourceFields.brideParents);
      if (sourceFields.groomParents) params.set('groomParents', sourceFields.groomParents);
      if (sourceFields.message) params.set('message', sourceFields.message);
      if (sourceFields.rsvp) params.set('rsvp', sourceFields.rsvp);
      params.set('audioSource', sourceFields.audioSource || '/audio/mast-magan.mp3');
      if (sourceFields.audioStartTime) params.set('audioStart', String(sourceFields.audioStartTime));
      if (sourceFields.audioClipDuration) params.set('audioClipDuration', String(sourceFields.audioClipDuration));
      return `/template-03?${params.toString()}`;
    }

    if (templateKey === 'template-02') {
      if (sourceFields.firstName) params.set('firstName', sourceFields.firstName);
      if (sourceFields.secondName) params.set('secondName', sourceFields.secondName);
      if (sourceFields.nameJoiner) params.set('nameJoiner', sourceFields.nameJoiner);
      params.set('names', sourceFields.names || 'Arjun & Sia');
      params.set('date', sourceFields.date || 'Saturday, 13 February 2027');
      if (sourceFields.time) params.set('time', sourceFields.time);
      params.set('venue', sourceFields.venue || 'Rambagh Palace, Jaipur');
      params.set('city', sourceFields.city || 'Jaipur, Rajasthan');
      if (sourceFields.host) {
        params.set('host', sourceFields.host);
        params.set('family', sourceFields.host);
      }
      if (sourceFields.brideParents) params.set('brideParents', sourceFields.brideParents);
      if (sourceFields.groomParents) params.set('groomParents', sourceFields.groomParents);
      if (sourceFields.message) params.set('message', sourceFields.message);
      if (sourceFields.rsvp) params.set('rsvp', sourceFields.rsvp);
      for (let i = 1; i <= 8; i++) {
        const evP = safeUrl(sourceFields[`evPhoto${i}`] || sourceFields.events?.[i - 1]?.photo);
        if (evP) params.set(`evPhoto${i}`, evP);
      }
      params.set('audioSource', sourceFields.audioSource || '/audio/kudmayi.mp3');
      if (sourceFields.audioStartTime !== undefined) params.set('audioStart', String(sourceFields.audioStartTime));
      if (sourceFields.audioClipDuration !== undefined) params.set('audioClipDuration', String(sourceFields.audioClipDuration));
      return `/template-02?${params.toString()}`;
    }

    // Default: template-01
    params.set('names', sourceFields.names || 'Aarav & Riya');
    params.set('date', sourceFields.date || 'Friday, 18 December 2026');
    params.set('time', sourceFields.time || '5:00 PM Onwards');
    params.set('venue', sourceFields.venue || 'The Heritage Palace & Gardens');
    params.set('city', sourceFields.city || 'Jaipur, Rajasthan');
    if (sourceFields.brideParents) params.set('brideParents', sourceFields.brideParents);
    if (sourceFields.groomParents) params.set('groomParents', sourceFields.groomParents);
    if (sourceFields.host) params.set('host', sourceFields.host);
    if (sourceFields.message) params.set('message', sourceFields.message);
    if (sourceFields.rsvp) params.set('rsvp', sourceFields.rsvp);
    if (sourceFields.audioSource) params.set('audioSource', sourceFields.audioSource);
    if (sourceFields.audioStartTime) params.set('audioStart', String(sourceFields.audioStartTime));
    const BUILTIN_ROUTES = ['/template-01', '/template-02', '/template-03', '/template-04', '/template-05', '/template-06', '/template-07', '/template-08', '/template-09', '/template-10', '/template-11', '/valentine', '/birthday', '/date-planner'];
    const defaultTargetPath =
      liveDemoRoute && !BUILTIN_ROUTES.includes(liveDemoRoute)
        ? liveDemoRoute
        : `/${templateKey}`;
    return `${defaultTargetPath}?${params.toString()}`;
  };

  // Keep iframe URL stable per templateKey/liveDemoRoute so live edits sync seamlessly without resetting entrance gates!
  const initialPreviewUrl = useMemo(() => {
    const u = buildPreviewUrl(fields);
    return u + (u.includes('?') ? '&studio=1' : '?studio=1');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templateKey, liveDemoRoute]);

  const fullInvitationUrl = (() => {
    const raw = buildPreviewUrl(fields);
    const [pathname, qs = ''] = raw.split('?');
    const p = new URLSearchParams(qs);
    p.delete('mode');
    p.delete('view');
    p.delete('auto');
    p.delete('studio');
    const cleanQs = p.toString();
    return cleanQs ? `${pathname}?${cleanQs}` : pathname;
  })();

  const handleOpenFullscreenPreview = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    // Open tab synchronously within user gesture to avoid popup blockers
    const previewTab = typeof window !== 'undefined' ? window.open('about:blank', '_blank') : null;
    if (previewTab) {
      try {
        previewTab.opener = null;
      } catch {}
    }

    try {
      const res = await fetch('/api/studio/preview-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ previewUrl: fullInvitationUrl }),
      });
      const data = await res.json().catch(() => ({}));
      const target = res.ok && data?.success && data?.signedPreviewUrl ? data.signedPreviewUrl : null;
      if (target) {
        if (previewTab) {
          previewTab.location.replace(target);
        } else {
          window.open(target, '_blank', 'noopener,noreferrer');
        }
        return;
      }
    } catch {
      // Fall back to clean template demo if signing fails
    }

    const fallbackDemo = fullInvitationUrl.split('?')[0] || '/';
    if (previewTab) {
      previewTab.location.replace(fallbackDemo);
    }
  };

  // Shared photo uploader strip for ceremonies, story milestones, memories & gallery items
  const renderItemPhotoUploader = ({
    previewSrc,
    label,
    progressKey,
    uploadFieldKey,
    index,
    itemType,
    onClear,
  }: {
    previewSrc: string;
    label: string;
    progressKey: string;
    uploadFieldKey: string;
    index?: number;
    itemType?: 'event' | 'story' | 'memory' | 'gallery';
    onClear?: () => void;
  }) => {
    const busy = !!genericUploadProgress[progressKey];
    return (
      <div className="flex items-center gap-2.5 p-2 rounded-lg bg-white/80 border border-[#E5D7BE]">
        <div className="w-12 h-12 rounded-lg overflow-hidden border border-[#DFCEAF] bg-[#EFE7D5]/40 shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={previewSrc} alt={label} className="w-full h-full object-cover" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <label className="cursor-pointer inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 bg-[#A77B35] hover:bg-[#8F6E3B] text-white rounded-md transition-all shadow-2xs">
              {busy ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>Uploading...</span>
                </>
              ) : (
                <>
                  <Camera className="w-3 h-3" />
                  <span>{label}</span>
                </>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={busy}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleGenericImageUpload(uploadFieldKey, f, index, itemType);
                }}
                className="hidden"
              />
            </label>
            {onClear && (
              <button
                type="button"
                onClick={onClear}
                className="text-[10px] font-medium px-2 py-1 rounded border border-[#DFCEAF] text-[#7A634E] hover:text-[#2C2114] hover:bg-[#FAF7F0] cursor-pointer"
                title="Reset to default artwork"
              >
                Reset
              </button>
            )}
          </div>
          <p className="text-[10px] text-[#7A634E] mt-0.5 truncate">
            Updates photo in the live left preview immediately
          </p>
        </div>
      </div>
    );
  };

  const studioStageTheme = resolveStageBackdrop(templateKey);

  return (
    <div className="w-full h-screen max-h-screen bg-[#F4EFE6] flex flex-col select-none overflow-hidden">
      {/* Top Studio Bar (Hidden when embedded inside APK native EditorHeader to avoid double headers) */}
      {!isAppEmbedded && (
        <div className="bg-[#FAF7F2] border-b border-[#DFCEAF] px-2 sm:px-6 py-2 sm:py-3 flex items-center justify-between gap-1.5 sm:gap-2 z-30 sticky top-0 max-w-full overflow-hidden shrink-0">
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 flex-1 mr-1 overflow-hidden">
            <Link
              href="/templates"
              className="p-1 sm:p-1.5 rounded-lg hover:bg-[#EFE6D5] text-[#49341F] transition-colors shrink-0"
              title="Back to Templates"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="min-w-0 flex-1 overflow-hidden">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-[11px] font-medium text-[#7A634E] hidden md:inline shrink-0">Personalizing:</span>
                <h1 className="text-xs sm:text-sm font-serif italic text-[#8F6E3B] font-semibold truncate leading-tight max-w-[175px] xs:max-w-[220px] sm:max-w-xs md:max-w-md">
                  {liveTemplate.title || baseTemplate.title}
                </h1>
              </div>
              <p className="text-[10px] text-[#7A634E] hidden sm:block truncate">
                {liveTemplate.occasion || baseTemplate.occasion} • Full Digital Invitation Suite &amp; Live Music Studio
              </p>
            </div>
          </div>

          {/* Action Controls */}
          <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
            <button
              onClick={handleReset}
              className="hidden md:flex px-2.5 py-1.5 text-xs text-[#6B533E] hover:text-[#2C2114] items-center gap-1 rounded-lg hover:bg-[#EFE6D5] transition-colors"
              title="Reset to Template Defaults"
            >
              <span>Reset</span>
            </button>

            {/* Persistent Save Draft Button */}
            <button
              onClick={() => saveDraftToServer()}
              disabled={isDraftSaving}
              className="px-2 sm:px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-[#A77B35] text-[#5C4523] bg-white hover:bg-[#FAF7F0] flex items-center gap-1 sm:gap-1.5 transition-colors cursor-pointer shadow-xs shrink-0"
              title="Save your progress to resume anytime"
            >
              {draftSaveStatus === 'saving' ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-[#8F6E3B] border-t-transparent rounded-full animate-spin" />
                  <span className="hidden sm:inline">Saving...</span>
                </>
              ) : draftSaveStatus === 'saved' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700 hidden sm:inline">Saved</span>
                  <span className="text-emerald-700 sm:hidden">Saved</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5 text-[#8F6E3B]" />
                  <span className="hidden sm:inline">Save Draft</span>
                  <span className="sm:hidden text-[11px]">Save</span>
                </>
              )}
            </button>

            {/* Mobile compact Cart shortcut in top bar */}
            <Link
              href="/cart"
              className="sm:hidden relative p-1.5 rounded-lg border border-[#DFCEAF] bg-white text-[#5C4523] shrink-0"
              title="View Cart"
              aria-label="View Cart"
            >
              <ShoppingBag className="w-4 h-4 text-[#8F6E3B]" />
              {cart.length > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#B62A42] text-white text-[9px] font-bold flex items-center justify-center">
                  {cart.length}
                </span>
              )}
            </Link>

            {/* Desktop Secondary: Add to Cart */}
            <button
              onClick={() => handleSaveAndContinue('/cart')}
              disabled={addingToCart}
              className="hidden sm:flex px-3 py-2 text-xs font-semibold rounded-xl border border-[#A77B35] text-[#5C4523] bg-white hover:bg-[#FAF7F0] items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 shrink-0"
              title="Save to Cart for multi-card checkout"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#8F6E3B]" />
              <span>{cart.length > 0 ? `Cart (${cart.length})` : 'Add to Cart'}</span>
            </button>

            {/* Desktop Primary CTA: High-Contrast Publish & Pay */}
            <button
              onClick={() => handleSaveAndContinue('/checkout')}
              disabled={addingToCart}
              className="hidden sm:flex px-5 py-2 text-[13px] font-bold rounded-xl publish-cta-highlight text-white items-center gap-2 transition-all cursor-pointer transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 shrink-0"
            >
              {addingToCart ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Preparing Checkout...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-[#F7D77E] shrink-0" />
                  <span>Publish &amp; Pay</span>
                  <span className="px-2 py-0.5 rounded-md bg-[#F7D77E] text-[#1D1408] text-xs font-extrabold leading-none shadow-2xs">
                    ₹{templatePrice}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#F7D77E] shrink-0" />
                </>
              )}
            </button>
          </div>
        </div>
      )}

          {/* Mobile View Toggle Bar: Live Preview vs Customize Form */}
          <div className="md:hidden flex items-center justify-between px-3 py-2 bg-[#FAF7F2] border-b border-[#DFCEAF] gap-2 shrink-0">
            <div className="flex items-center gap-1.5 bg-[#EFE7D5]/80 p-1 rounded-xl flex-1 shadow-inner">
              <button
                type="button"
                onClick={() => setMobileView('preview')}
                className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${mobileView === 'preview'
                  ? 'bg-[#8F6E3B] text-white shadow-xs'
                  : 'text-[#6B533E] hover:text-[#2C2114]'
                  }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>📱 Live Preview</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileView('edit')}
                className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${mobileView === 'edit'
                  ? 'bg-[#8F6E3B] text-white shadow-xs'
                  : 'text-[#6B533E] hover:text-[#2C2114]'
                  }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>✍️ Edit Form</span>
              </button>
            </div>
          </div>

          {/* Main Studio Work Area */}
          <div className="flex-1 grid grid-cols-1 md:grid-cols-12 min-h-0 h-full overflow-hidden">
            {/* LEFT / CENTER: Interactive Live Mockup Viewport (Col 7) */}
            <div
              className={`md:col-span-6 lg:col-span-7 p-3 sm:p-6 flex-col items-center justify-between h-full min-h-0 overflow-y-auto overflow-x-hidden relative md:sticky md:top-0 ${mobileView === 'preview' ? 'flex' : 'hidden md:flex'
                }`}
              style={{
                backgroundColor:
                  templateId === 'tpl-wedding-night-12'
                    ? '#071426'
                    : templateId === 'tpl-valentine-propose-13'
                      ? '#07181d'
                      : templateId === 'tpl-valentine-rose-14'
                        ? '#2b0912'
                        : templateId === 'tpl-valentine-chocolate-15'
                          ? '#2b140d'
                          : templateId === 'tpl-valentine-teddy-16'
                            ? '#3a0d19'
                            : studioStageTheme.baseColor,
              }}
            >
              {/* Bespoke Non-Blur Theme Backdrop for Studio Left Viewport */}
              {templateId === 'tpl-valentine-propose-13' ? (
                <div
                  className="absolute inset-0 bg-cover bg-center pointer-events-none"
                  style={{ backgroundImage: "url('/images/templates/midnight-promise-bg.jpg')" }}
                />
              ) : templateId === 'tpl-valentine-rose-14' ? (
                <div
                  className="absolute inset-0 bg-cover bg-center pointer-events-none"
                  style={{ backgroundImage: "url('/images/templates/eternal-rose-bg.jpg')" }}
                />
              ) : templateId === 'tpl-valentine-chocolate-15' ? (
                <div
                  className="absolute inset-0 bg-cover bg-center pointer-events-none"
                  style={{ backgroundImage: "url('/images/templates/chocolate-day-bg.jpg')" }}
                />
              ) : templateId === 'tpl-valentine-teddy-16' ? (
                <div
                  className="absolute inset-0 bg-cover bg-center pointer-events-none"
                  style={{ backgroundImage: "url('/images/templates/teddy-day-bg.jpg')" }}
                />
              ) : templateId !== 'tpl-wedding-night-12' ? (
                <StageBackdropLayer theme={studioStageTheme} variant="studio" />
              ) : null}

              {/* Header Status Badge */}
              <div
                className="relative z-10 flex items-center gap-2 px-4 py-1.5 rounded-full border mb-3 text-xs font-semibold backdrop-blur-md"
                style={studioStageTheme.studioBadgeStyle}
              >
                <Smartphone className="w-3.5 h-3.5" style={{ color: studioStageTheme.studioBadgeIconColor }} />
                <span>
                  📱 Live Mobile Invitation • {templateKey.toUpperCase()} Real-Time Preview
                </span>
              </div>

              {/* SMARTPHONE MOCKUP */}
              <div className="relative z-10 flex flex-col items-center my-auto w-full">
                <div
                  className="relative w-[320px] sm:w-[360px] h-[640px] sm:h-[680px] max-h-[70vh] rounded-[44px] border-[10px] bg-black overflow-hidden flex flex-col"
                  style={studioStageTheme.phoneFrameStyle}
                >
                  {/* Dynamic Island */}
                  <div className="absolute top-2.5 left-1/2 -translate-x-1/2 z-30 w-24 h-4 bg-[#181F2C] rounded-full flex items-center justify-end px-3">
                    <div className="w-2 h-2 rounded-full bg-[#0E1524]" />
                  </div>

                  {/* Dynamic Live Invitation Iframe */}
                  <iframe
                    ref={iframeRef}
                    key={templateKey}
                    src={initialPreviewUrl}
                    onLoad={handleIframeLoad}
                    title="Live Mobile Invitation Preview"
                    className="w-full h-full border-none bg-[#091321] no-scrollbar"
                    allow="autoplay; encrypted-media"
                  />
                </div>

                {/* External Fullscreen Preview (session-bound signed preview token; not shareable as free link) */}
                <button
                  type="button"
                  onClick={handleOpenFullscreenPreview}
                  className="mt-3 px-4 py-1.5 rounded-full border text-xs font-manrope font-semibold flex items-center gap-1.5 transition-all backdrop-blur-md hover:brightness-105 cursor-pointer"
                  style={studioStageTheme.studioLinkStyle}
                >
                  <span>Open Fullscreen Preview ({fields.songTitle || 'Selected Song'})</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Bottom status note */}
              <div className="relative z-10 mt-3 text-center">
                <p
                  className="text-[11px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1 rounded-full border backdrop-blur-md"
                  style={studioStageTheme.studioNoteStyle}
                >
                  <Sparkles className="w-3 h-3" style={{ color: studioStageTheme.studioBadgeIconColor }} />
                  <span>Real-time instant synchronization • All edits update your live page immediately</span>
                </p>
              </div>

              {/* Mobile shortcut to switch to edit */}
              <div className="md:hidden w-full mt-4 pb-2">
                <button
                  type="button"
                  onClick={() => setMobileView('edit')}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#8F6E3B] via-[#A77B35] to-[#7A5722] text-white font-serif font-bold text-xs tracking-wide shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sliders className="w-4 h-4 text-[#FFF2D4]" />
                  <span>Customize Details &amp; Music &rarr;</span>
                </button>
              </div>
            </div>

            {/* RIGHT PANEL: Customization Controls (Col 5) */}
            <div className={`md:col-span-6 lg:col-span-5 bg-white border-t md:border-t-0 md:border-l border-[#DFCEAF] flex-col h-full min-h-0 overflow-y-auto ${mobileView === 'edit' ? 'flex' : 'hidden md:flex'
              }`}>
              {/* Mobile view quick switcher to preview */}
              <div className="md:hidden flex items-center justify-between px-4 py-2 bg-[#FAF7F0] border-b border-[#EFE7D5] text-xs shrink-0">
                <span className="text-[11px] text-[#7A634E] font-medium">
                  Editing: {activeTab === 'text' ? 'Invitation Details' : 'Music Freedom'}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileView('preview')}
                  className="text-[#8F6E3B] font-semibold text-xs flex items-center gap-1.5 hover:underline cursor-pointer bg-white px-2.5 py-1 rounded-lg border border-[#DFCEAF] shadow-2xs"
                >
                  <Smartphone className="w-3.5 h-3.5 text-[#8F6E3B]" />
                  <span>View in Phone Preview ↗</span>
                </button>
              </div>

              {/* Tabs Navigation */}
              <div className="flex border-b border-[#EFE7D5] bg-[#FAF7F2] sticky top-0 z-10 shrink-0">
                <button
                  onClick={() => setActiveTab('text')}
                  className={`flex-1 py-3 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors border-b-2 cursor-pointer ${activeTab === 'text'
                    ? 'border-[#8F6E3B] text-[#8F6E3B] bg-white'
                    : 'border-transparent text-[#6B533E] hover:text-[#2C2114]'
                    }`}
                >
                  <Type className="w-3.5 h-3.5" />
                  <span>Details</span>
                </button>

                <button
                  onClick={() => setActiveTab('music')}
                  className={`flex-1 py-3 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors border-b-2 cursor-pointer ${activeTab === 'music'
                    ? 'border-[#8F6E3B] text-[#8F6E3B] bg-white'
                    : 'border-transparent text-[#6B533E] hover:text-[#2C2114]'
                    }`}
                >
                  <Music className="w-3.5 h-3.5" />
                  <span>Music Freedom</span>
                </button>
              </div>

              {/* TAB 1: DETAILS (IVORY & GOLD ACCORDION STUDIO) */}
              {activeTab === 'text' && (
                <div className="p-4 sm:p-5 space-y-4 pb-8 md:pb-36 bg-[#FAF7F2]/40">
                  <div className="text-xs text-[#7A634E] pb-2.5 border-b border-[#EFE7D5] flex flex-wrap items-center justify-between gap-2">
                    <span>
                      Open any step to customize. Editing a ceremony or section automatically opens it on the left preview.
                    </span>
                    {photoConfig.totalSlots > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setOpenStep('photos');
                          focusPreviewSection(
                            photoConfig.hasVideoSlots
                              ? 'hero'
                              : photoConfig.hasHeroPhoto
                                ? 'photo'
                                : templateKey === 'valentine'
                                  ? 'story'
                                  : 'event'
                          );
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F5EEDB] hover:bg-[#EDE1C2] border border-[#DFCDB0] text-[#8F6E3B] text-[11px] font-semibold transition-colors cursor-pointer shrink-0"
                      >
                        <Camera className="w-3 h-3" />
                        <span>
                          {photoConfig.hasVideoSlots
                            ? 'Your Videos'
                            : photoConfig.hasHeroPhoto
                              ? 'Main Photo'
                              : 'Your Photos'}
                        </span>
                      </button>
                    )}
                  </div>

                  <StudioDetailsSteps
                    templateKey={templateKey}
                    fields={fields}
                    defaultEvents={baseTemplate.defaultFields.events}
                    photoConfig={photoConfig}
                    openStep={openStep}
                    setOpenStep={setOpenStep}
                    handleFieldChange={handleFieldChange}
                    updateNamesAndJoiner={updateNamesAndJoiner}
                    handleEventChange={handleEventChange}
                    handleAddEvent={handleAddEvent}
                    handleRemoveEvent={handleRemoveEvent}
                    handleStoryChange={handleStoryChange}
                    handleMemoryChange={handleMemoryChange}
                    handleGenericImageUpload={handleGenericImageUpload}
                    handleVideoOrPhotoUpload={handleVideoOrPhotoUpload}
                    genericUploadProgress={genericUploadProgress}
                    renderItemPhotoUploader={renderItemPhotoUploader}
                    focusPreviewSection={focusPreviewSection}
                    photoInputRef={photoInputRef}
                    handlePhotoUpload={handlePhotoUpload}
                    activeHighlightSlot={activeHighlightSlot}
                    isUploadingPhoto={isUploadingPhoto}
                    photoUploadSuccess={photoUploadSuccess}
                    photoUploadError={photoUploadError}
                    customPhotoUrlInput={customPhotoUrlInput}
                    setCustomPhotoUrlInput={setCustomPhotoUrlInput}
                    handleApplyCustomPhotoUrl={handleApplyCustomPhotoUrl}
                    getEffectivePhoto={getEffectivePhoto}
                    isPlayingAudio={isPlayingAudio}
                    toggleAudioPreview={toggleAudioPreview}
                    formatSeconds={formatSeconds}
                    onOpenMusicTab={() => setActiveTab('music')}
                  />
                  {renderSaveChangesBar(
                    photoConfig.totalSlots > 0
                      ? '✦ Saves all custom dates, names, venues & photos'
                      : '✦ Saves all custom dates, names, venues & functions'
                  )}
                </div>
              )}

              {/* TAB 2: MUSIC FREEDOM ("USE WHATEVER SONG WE WANT") */}
              {activeTab === 'music' && (
                <div className="p-4 sm:p-6 space-y-6 pb-8 md:pb-36">
                  {/* Introduction Note */}
                  <div className="p-4 rounded-xl bg-[#FAF7F0] border border-[#E8DFC8] space-y-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#8F6E3B] uppercase tracking-wider">
                      <Music className="w-4 h-4" />
                      <span>Music Freedom Studio</span>
                    </div>
                    <p className="text-xs text-[#5C4523] leading-relaxed">
                      Choose from our curated iconic soundtracks, <strong>upload your own song</strong> from your device, or paste any audio URL. Crop the start time just like an Instagram Story!
                    </p>
                  </div>

                  {/* Real-time Status / Alert Banners */}
                  {isUploadingAudio && (
                    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-center gap-2.5 text-xs font-semibold animate-pulse">
                      <Loader2 className="w-4 h-4 animate-spin text-amber-600 shrink-0" />
                      <span>Uploading your audio to You Are Mine cloud...</span>
                    </div>
                  )}

                  {audioUploadMessage && (
                    <div className="p-3.5 rounded-xl bg-green-50 border border-green-200 text-green-900 flex items-center gap-2.5 text-xs font-semibold animate-fade-in">
                      <Check className="w-4 h-4 text-green-600 shrink-0" />
                      <span>{audioUploadMessage}</span>
                    </div>
                  )}

                  {audioUploadError && (
                    <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 flex items-center gap-2.5 text-xs font-semibold animate-fade-in">
                      <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                      <span>{audioUploadError}</span>
                    </div>
                  )}

                  {/* SECTION A: Upload Custom Song */}
                  <div className="space-y-3">
                    <label className="block text-xs font-bold text-[#2C2114] uppercase tracking-wider">
                      📁 Option 1: Upload Your Own Song (MP3 / Audio)
                    </label>
                    <input
                      type="file"
                      ref={fileInputRef}
                      accept="audio/*,.mp3,.wav,.aac,.m4a,.ogg"
                      onChange={handleAudioUpload}
                      disabled={isUploadingAudio}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={isUploadingAudio}
                      onClick={() => fileInputRef.current?.click()}
                      className={`w-full p-4 rounded-xl border-2 border-dashed border-[#A77B35] bg-[#FFFDF9] hover:bg-[#FAF5EA] text-[#5C4523] flex flex-col items-center justify-center gap-2 transition-all cursor-pointer group ${isUploadingAudio ? 'opacity-60 cursor-not-allowed' : ''
                        }`}
                    >
                      {isUploadingAudio ? (
                        <Loader2 className="w-6 h-6 text-[#A77B35] animate-spin" />
                      ) : (
                        <Upload className="w-6 h-6 text-[#A77B35] group-hover:scale-110 transition-transform" />
                      )}
                      <span className="text-xs font-bold text-[#2C2114]">
                        {isUploadingAudio ? 'Uploading Song...' : 'Choose Song From Your Device'}
                      </span>
                      <span className="text-[11px] text-[#7A634E]">
                        Supports MP3, WAV, AAC, M4A &bull; Plays instantly
                      </span>
                    </button>
                  </div>

                  {/* SECTION B: Custom Web Audio URL */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-[#2C2114] uppercase tracking-wider">
                      🔗 Option 2: Paste Any Direct Audio Link
                    </label>
                    <form onSubmit={handleCustomUrlSubmit} className="flex gap-2">
                      <input
                        type="url"
                        value={customUrlInput}
                        onChange={(e) => setCustomUrlInput(e.target.value)}
                        placeholder="https://example.com/your-song.mp3"
                        className="flex-1 px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-lg bg-[#8F6E3B] text-white text-xs font-semibold hover:bg-[#7D5F31] transition-colors cursor-pointer"
                      >
                        Apply
                      </button>
                    </form>
                  </div>

                  {/* SECTION C: Curated Iconic Soundtracks */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <label className="block text-xs font-bold text-[#2C2114] uppercase tracking-wider">
                          ✨ Option 3: Iconic Soundtrack Collection ({ALL_SONGS.length} Songs)
                        </label>
                        <p className="text-[11px] text-[#7A634E] mt-0.5">
                          Explore hand-curated Bollywood &amp; celebration hits with instant audio preview.
                        </p>
                      </div>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#8F6E3B]/10 text-[#8F6E3B]">
                        {filteredSongs.length} Songs
                      </span>
                    </div>

                    {/* Search Bar */}
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#8F6E3B]">
                        <Search className="w-4 h-4" />
                      </div>
                      <input
                        type="text"
                        value={songSearchQuery}
                        onChange={(e) => handleSearchChange(e.target.value)}
                        placeholder="Search by song name, movie, singer, or # (e.g. Alfaaz, Mangal Rang, Kesariya)..."
                        className="w-full pl-9 pr-9 py-2.5 text-xs rounded-xl border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-2 focus:ring-[#8F6E3B] placeholder:text-[#A08A75] text-[#2C2114] transition-all"
                      />
                      {songSearchQuery && (
                        <button
                          type="button"
                          onClick={() => handleSearchChange('')}
                          className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#8F6E3B] hover:text-[#5C4523] cursor-pointer"
                          title="Clear search"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {/* Category Filter Pills */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {SONG_CATEGORIES.map((cat) => {
                        const count = SONG_COUNTS[cat];
                        const isActive = selectedSongCategory === cat;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => handleCategoryChange(cat)}
                            className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${isActive
                              ? 'bg-[#8F6E3B] text-white shadow-sm'
                              : 'bg-[#F4EFE6] text-[#6B533E] hover:bg-[#EAE2D2]'
                              }`}
                          >
                            <span>{cat}</span>
                            <span
                              className={`text-[9.5px] px-1.5 py-0.2 rounded-full ${isActive
                                ? 'bg-white/20 text-white'
                                : 'bg-black/5 text-[#8F6E3B]'
                                }`}
                            >
                              {count}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Active Song Banner */}
                    {fields.songTitle && (
                      <div className="p-2.5 rounded-lg bg-[#FAF7F0] border border-[#8F6E3B]/30 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 truncate">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0 animate-pulse" />
                          <span className="text-[11px] text-[#5C4523] truncate">
                            Active Soundtrack: <strong className="text-[#2C2114]">{fields.songTitle}</strong>
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Paginated Songs List */}
                    {paginatedSongs.length === 0 ? (
                      <div className="p-8 text-center bg-[#FAF7F0] rounded-xl border border-dashed border-[#DFCEAF] space-y-2">
                        <Music className="w-8 h-8 text-[#A08A75] mx-auto opacity-60" />
                        <p className="text-xs font-semibold text-[#5C4523]">
                          No songs found matching &ldquo;{songSearchQuery}&rdquo;
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setSongSearchQuery('');
                            setSelectedSongCategory('All');
                            setSongCurrentPage(1);
                          }}
                          className="text-xs text-[#8F6E3B] underline font-semibold hover:text-[#5C4523] cursor-pointer"
                        >
                          Reset filters &amp; view all {ALL_SONGS.length} songs
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {paginatedSongs.map((song) => {
                          const isSelected =
                            fields.audioSource === song.source ||
                            fields.songTitle === `${song.title} (${song.movie})` ||
                            fields.songTitle === `${song.title} — ${song.movie}` ||
                            fields.songTitle === song.title ||
                            (Boolean(fields.songTitle) &&
                              fields.songTitle?.toLowerCase().includes(song.title.toLowerCase()) &&
                              fields.songTitle?.toLowerCase().includes(song.movie.toLowerCase()));

                          const isPlayingThis = isSelected && isPlayingAudio;

                          return (
                            <div
                              key={song.id}
                              onClick={() => handleSelectSong(song)}
                              className={`w-full p-3 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer group ${isSelected
                                ? 'bg-[#FAF7F0] border-[#8F6E3B] ring-1.5 ring-[#8F6E3B] shadow-sm'
                                : 'bg-white border-[#E8DFC8] hover:bg-[#FAF7F2] hover:border-[#D5C4A6]'
                                }`}
                            >
                              <div className="flex items-center gap-3 min-w-0 pr-2">
                                {/* Interactive Song Number & Play/Pause Button */}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleToggleSongPlay(song);
                                  }}
                                  className={`w-10 h-10 rounded-xl flex flex-col items-center justify-center shrink-0 text-center transition-all cursor-pointer shadow-xs ${isPlayingThis
                                    ? 'bg-amber-600 text-white ring-2 ring-amber-400/50 scale-105'
                                    : isSelected
                                      ? 'bg-[#8F6E3B] text-white'
                                      : 'bg-[#F2ECE0] text-[#6B533E] group-hover:bg-[#E4D9C5] group-hover:text-[#4A3723]'
                                    }`}
                                  title={isPlayingThis ? 'Pause music' : 'Play audio preview'}
                                >
                                  {isPlayingThis ? (
                                    <Pause className="w-4 h-4 fill-white" />
                                  ) : (
                                    <Play className="w-4 h-4 ml-0.5 fill-current opacity-85 group-hover:opacity-100" />
                                  )}
                                  <span className="text-[8px] font-mono font-bold leading-none mt-0.5">
                                    #{song.number}
                                  </span>
                                </button>

                                {/* Song Metadata */}
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="block text-xs font-bold text-[#2C2114] truncate">
                                      {song.title}
                                    </span>
                                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#F0E8D8] text-[#7A634E] font-medium shrink-0">
                                      {song.movie}
                                    </span>
                                    {isPlayingThis && (
                                      <span className="text-[9.5px] px-2 py-0.5 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-800 font-bold shrink-0 flex items-center gap-1 shadow-xs">
                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                                        <span>Playing Full Song 🔊</span>
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-2 mt-0.5">
                                    <span className="text-[10px] text-[#8C7662] truncate">
                                      {song.artist}
                                    </span>
                                    <span className="text-[10px] text-[#C4B39B]">•</span>
                                    <span className="text-[9.5px] text-[#A08A75] italic shrink-0">
                                      {song.tag}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* Action Controls & Active Status */}
                              <div className="shrink-0 flex items-center gap-2">
                                {isSelected ? (
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleToggleSongPlay(song);
                                      }}
                                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer shadow-xs ${isPlayingAudio
                                        ? 'bg-amber-600 hover:bg-amber-700 text-white'
                                        : 'bg-[#8F6E3B] hover:bg-[#7D5F31] text-white'
                                        }`}
                                    >
                                      {isPlayingAudio ? (
                                        <>
                                          <Pause className="w-3 h-3 fill-current" />
                                          <span>Pause</span>
                                        </>
                                      ) : (
                                        <>
                                          <Play className="w-3 h-3 fill-current" />
                                          <span>Play</span>
                                        </>
                                      )}
                                    </button>
                                    <span className="px-2.5 py-1 rounded-full bg-[#8F6E3B]/15 border border-[#8F6E3B]/30 text-[#8F6E3B] text-[10px] font-bold flex items-center gap-1">
                                      <Check className="w-3 h-3 stroke-[2.5]" />
                                      <span>Active</span>
                                    </span>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleSelectSong(song);
                                    }}
                                    className="px-3 py-1.5 rounded-full bg-[#8F6E3B] hover:bg-[#7A5D2E] text-white text-[10px] font-bold flex items-center gap-1 transition-all shadow-xs group-hover:scale-105 active:scale-95 cursor-pointer"
                                  >
                                    <Play className="w-2.5 h-2.5 fill-current" />
                                    <span>Play &amp; Choose</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Pagination Controls */}
                    {totalSongPages > 1 && (
                      <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-[#E8DFC8]">
                        <span className="text-[11px] text-[#7A634E]">
                          Showing {(activeSongPage - 1) * SONGS_PER_PAGE + 1}–
                          {Math.min(activeSongPage * SONGS_PER_PAGE, filteredSongs.length)} of{' '}
                          {filteredSongs.length} songs (Page {activeSongPage} of {totalSongPages})
                        </span>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={activeSongPage <= 1}
                            onClick={() => setSongCurrentPage((p) => Math.max(1, p - 1))}
                            className="px-2.5 py-1 rounded-lg border border-[#DFCEAF] bg-white text-xs font-semibold text-[#5C4523] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#FAF7F2] flex items-center gap-0.5 transition-colors cursor-pointer"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                            <span>Prev</span>
                          </button>

                          {/* Dynamic page pill numbers */}
                          <div className="flex items-center gap-1 px-1">
                            {Array.from({ length: totalSongPages }, (_, i) => i + 1)
                              .filter((pageNum) => {
                                if (totalSongPages <= 6) return true;
                                if (pageNum === 1 || pageNum === totalSongPages) return true;
                                return Math.abs(pageNum - activeSongPage) <= 1;
                              })
                              .map((pageNum, idx, arr) => {
                                const prevPage = arr[idx - 1];
                                const showEllipsis = prevPage && pageNum - prevPage > 1;
                                const isCurrent = pageNum === activeSongPage;

                                return (
                                  <React.Fragment key={pageNum}>
                                    {showEllipsis && (
                                      <span className="text-xs text-[#A08A75] px-0.5">...</span>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => setSongCurrentPage(pageNum)}
                                      className={`w-7 h-7 rounded-lg text-xs font-bold transition-all cursor-pointer ${isCurrent
                                        ? 'bg-[#8F6E3B] text-white shadow-xs'
                                        : 'bg-white border border-[#DFCEAF] text-[#5C4523] hover:bg-[#FAF7F2]'
                                        }`}
                                    >
                                      {pageNum}
                                    </button>
                                  </React.Fragment>
                                );
                              })}
                          </div>

                          <button
                            type="button"
                            disabled={activeSongPage >= totalSongPages}
                            onClick={() => setSongCurrentPage((p) => Math.min(totalSongPages, p + 1))}
                            className="px-2.5 py-1 rounded-lg border border-[#DFCEAF] bg-white text-xs font-semibold text-[#5C4523] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#FAF7F2] flex items-center gap-0.5 transition-colors cursor-pointer"
                          >
                            <span>Next</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* SECTION D: Instagram Story-Style Live Trimmer & Scrubber */}
                  <div className="p-4 rounded-2xl bg-gradient-to-b from-[#182338] to-[#0E1524] border border-[#D6B477]/40 text-[#FAF5ED] shadow-luxury space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-full bg-[#D6B477] text-[#091321] flex items-center justify-center font-bold text-sm shadow-md">
                          <Music className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-[#FFFDF7] tracking-wide">
                              {fields.songTitle || 'Current Soundtrack'}
                            </span>
                            <span className="px-1.5 py-0.5 rounded-full bg-[#D6B477]/20 border border-[#D6B477]/40 text-[9px] font-semibold text-[#E7CEA0]">
                              Story Trimmer
                            </span>
                          </div>
                          <span className="text-[10px] text-[#A7B5CC]">
                            Full Song Playback &bull; Custom Start Cropping
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={toggleAudioPreview}
                        className="px-3.5 py-1.5 rounded-full bg-[#D6B477] hover:bg-[#E7CEA0] text-[#091321] text-xs font-bold flex items-center gap-1.5 shadow-md transition-all cursor-pointer active:scale-95"
                      >
                        {isPlayingAudio ? (
                          <>
                            <Pause className="w-3.5 h-3.5" />
                            <span>Pause</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5" />
                            <span>Play</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Waveform graphic */}
                    <div className="relative pt-2 pb-1">
                      <div className="h-9 flex items-center justify-between gap-[2px] px-1 pointer-events-none opacity-85">
                        {[
                          35, 45, 20, 60, 80, 50, 90, 40, 75, 95, 30, 85, 100, 70, 90,
                          60, 40, 80, 100, 85, 60, 95, 75, 50, 90, 100, 80, 65, 45, 30,
                          85, 95, 70, 90, 100, 60, 85, 40, 60, 35
                        ].map((height, i) => {
                          const barTime = (i / 40) * audioDuration;
                          const selectedStart = Number(fields.audioStartTime) || 0;
                          const clipDur = Number(fields.audioClipDuration) || 0;
                          const isHighlighted = clipDur === 0
                            ? barTime >= selectedStart
                            : barTime >= selectedStart && barTime <= selectedStart + clipDur;
                          const isPlayed = barTime <= audioCurrentTime;
                          return (
                            <div
                              key={i}
                              className={`flex-1 rounded-full transition-all duration-150 ${isPlayed
                                ? 'bg-[#E5A842] shadow-[0_0_8px_rgba(229,168,66,0.8)]'
                                : isHighlighted
                                  ? 'bg-[#D6B477]/70'
                                  : 'bg-white/20'
                                }`}
                              style={{ height: `${height}%` }}
                            />
                          );
                        })}
                      </div>

                      <input
                        type="range"
                        min="0"
                        max={Math.max(60, audioDuration - 10)}
                        step="1"
                        value={Number(fields.audioStartTime) || 0}
                        onChange={(e) => handleSeekAudio(Number(e.target.value))}
                        className="w-full h-2 bg-[#253552] rounded-lg appearance-none cursor-pointer accent-[#E5A842] mt-2"
                      />

                      <div className="flex items-center justify-between text-[10px] text-[#A7B5CC] font-mono mt-1.5">
                        <span>
                          From:{' '}
                          <strong className="text-[#E5A842]">
                            {formatSeconds(Number(fields.audioStartTime) || 0)}
                          </strong>
                          {' → '}
                          To:{' '}
                          <strong className="text-[#E5A842]">
                            {Number(fields.audioClipDuration) > 0
                              ? formatSeconds((Number(fields.audioStartTime) || 0) + Number(fields.audioClipDuration))
                              : formatSeconds(audioDuration || 180)}
                          </strong>
                          {Number(fields.audioClipDuration) > 0 && (
                            <span className="text-[#E5A842] ml-1 font-semibold">({fields.audioClipDuration}s)</span>
                          )}
                        </span>
                        <span>
                          Playing:{' '}
                          <strong className="text-[#FFFDF7]">
                            {formatSeconds(audioCurrentTime)}
                          </strong>{' '}
                          / {formatSeconds(audioDuration)}
                        </span>
                      </div>
                    </div>

                    {/* Instagram Story Clip Duration Selector */}
                    <div className="pt-2 border-t border-[#D6B477]/20">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="block text-[10px] font-semibold text-[#D6B477] uppercase tracking-wider">
                          ⏱️ Clip Duration (Like Instagram Story):
                        </span>
                        <span className="text-[10px] font-mono text-[#E5A842]">
                          {Number(fields.audioClipDuration) > 0 ? `${fields.audioClipDuration} Seconds Loop` : 'Full Song Playback'}
                        </span>
                      </div>
                      <div className="grid grid-cols-5 gap-1.5">
                        {[
                          { label: '15s', sec: 15 },
                          { label: '30s', sec: 30 },
                          { label: '45s', sec: 45 },
                          { label: '60s', sec: 60 },
                          { label: 'Full', sec: 0 },
                        ].map((dur) => {
                          const currentDur = Number(fields.audioClipDuration) || 0;
                          const isSelected = currentDur === dur.sec;
                          return (
                            <button
                              key={dur.sec}
                              type="button"
                              onClick={() => {
                                handleFieldChange('audioClipDuration', dur.sec);
                                const start = Number(fields.audioStartTime) || 0;
                                handleSeekAudio(start);
                              }}
                              className={`py-1.5 px-1 rounded-lg text-xs font-bold text-center transition-all cursor-pointer border ${isSelected
                                ? 'bg-[#E5A842] text-[#0E1524] border-[#E5A842] shadow-sm scale-[1.02]'
                                : 'bg-[#152136] text-[#E2D5BE] border-[#2B3A59] hover:border-[#D6B477]/60 hover:bg-[#1E2E4A]'
                                }`}
                            >
                              <div>{dur.label}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Quick Presets */}
                    <div>
                      <span className="block text-[10px] font-semibold text-[#D6B477] uppercase tracking-wider mb-1.5">
                        ⚡ Quick Crop Moments:
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                        {[
                          { label: 'Start (0:00)', time: 0, note: 'Intro hook' },
                          { label: 'Vocals (0:15)', time: 15, note: 'Opening verse' },
                          { label: 'Chorus (0:45)', time: 45, note: 'Drop / Climax' },
                          { label: 'BGM (1:15)', time: 75, note: 'Orchestral' },
                        ].map((preset) => {
                          const isSelected = (Number(fields.audioStartTime) || 0) === preset.time;
                          return (
                            <button
                              key={preset.time}
                              type="button"
                              onClick={() => handleSeekAudio(preset.time)}
                              className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold text-center transition-all cursor-pointer border ${isSelected
                                ? 'bg-[#E5A842] text-[#0E1524] border-[#E5A842] shadow-sm font-bold scale-[1.02]'
                                : 'bg-[#152136] text-[#E2D5BE] border-[#2B3A59] hover:border-[#D6B477]/60 hover:bg-[#1E2E4A]'
                                }`}
                            >
                              <div>{preset.label}</div>
                              <div className={`text-[9px] ${isSelected ? 'text-[#0E1524]/80' : 'text-[#8A9DBA]'}`}>
                                {preset.note}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {renderSaveChangesBar('✦ Saves audio loop and start timestamp to preview')}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Mobile Bottom Thumb-Zone Express Bar (Skips cluttered Cart straight to Publish & Pay) */}
          <div
            className="md:hidden shrink-0 bg-[#FFFDF9]/95 backdrop-blur-md border-t border-[#DFCEAF] px-3 py-2.5 shadow-[0_-6px_24px_rgba(73,52,31,0.1)] flex items-center gap-2.5 z-30"
            style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 0.625rem)' }}
          >
            <div className="shrink-0 pr-1">
              <span className="text-[9.5px] uppercase tracking-wider text-[#7A634E] font-semibold block leading-tight">
                Instant Live
              </span>
              <span className="text-base font-serif font-bold text-[#2C2114] leading-tight">
                ₹{templatePrice}
              </span>
            </div>

            <button
              type="button"
              onClick={() => handleSaveAndContinue('/cart')}
              disabled={addingToCart}
              className="px-3 py-2.5 rounded-xl border border-[#DFCEAF] bg-white text-[#5C4523] text-xs font-semibold flex items-center gap-1.5 shrink-0 active:scale-[0.98] disabled:opacity-60 cursor-pointer"
              title="Save to Cart"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#8F6E3B]" />
              <span>Cart</span>
            </button>

            <button
              type="button"
              onClick={() => handleSaveAndContinue('/checkout')}
              disabled={addingToCart}
              className="flex-1 py-2.5 px-4 rounded-xl publish-cta-highlight text-white text-xs font-bold flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform disabled:opacity-60 cursor-pointer"
            >
              {addingToCart ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Opening Checkout...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-[#F7D77E] shrink-0" />
                  <span>Publish &amp; Pay</span>
                  <span className="px-1.5 py-0.5 rounded bg-[#F7D77E] text-[#1D1408] text-[11px] font-extrabold leading-none">
                    ₹{templatePrice}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#F7D77E]" />
                </>
              )}
            </button>
          </div>

          {/* Try-Before-You-Publish Modal */}
          <PublishModal
            isOpen={isPublishModalOpen}
            onClose={() => setIsPublishModalOpen(false)}
            draftId={draftId || undefined}
            template={{ ...baseTemplate, ...liveTemplate, price: templatePrice }}
            customFields={fields}
            customDesign={design}
            onPublished={(slug, url) => {
              console.log('Successfully published invitation:', url);
            }}
          />
        </div>
      );
}
