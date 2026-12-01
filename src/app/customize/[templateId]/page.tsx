'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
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
import { templatesData } from '@/data/templates';
import { EditableFields, DesignConfig, Template } from '@/types';
import { useCart } from '@/context/CartContext';
import {
  ALL_SONGS,
  SongItem,
  SONG_CATEGORIES,
  SongCategory,
  SONG_COUNTS,
} from '@/data/songs';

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
        (templateId === 'template-05' && t.liveDemoUrl === '/template-05')
    ) || templatesData[0];

  // Resolve template key
  const getTemplateKey = () => {
    if (
      templateId === 'date-planner' ||
      templateId === 'tpl-date-planner-07' ||
      templateId === 'our-date-planner' ||
      baseTemplate.id === 'tpl-date-planner-07' ||
      baseTemplate.liveDemoUrl === '/date-planner'
    ) {
      return 'date-planner';
    }
    if (
      templateId === 'template-05' ||
      templateId === 'tpl-wedding-south-indian-05' ||
      templateId === 'traditional-south-indian-wedding' ||
      baseTemplate.id === 'tpl-wedding-south-indian-05' ||
      baseTemplate.liveDemoUrl === '/template-05'
    ) {
      return 'template-05';
    }
    if (
      templateId === 'template-04' ||
      templateId === 'tpl-wedding-paper-palace-04' ||
      templateId === 'paper-palace-wedding' ||
      baseTemplate.id === 'tpl-wedding-paper-palace-04' ||
      baseTemplate.liveDemoUrl === '/template-04'
    ) {
      return 'template-04';
    }
    if (
      templateId === 'template-02' ||
      templateId === 'tpl-anniversary-gold-02' ||
      baseTemplate.id === 'tpl-anniversary-gold-02' ||
      baseTemplate.liveDemoUrl === '/template-02'
    ) {
      return 'template-02';
    }
    if (
      templateId === 'template-03' ||
      templateId === 'tpl-engagement-garden-03' ||
      baseTemplate.id === 'tpl-engagement-garden-03' ||
      baseTemplate.liveDemoUrl === '/template-03'
    ) {
      return 'template-03';
    }
    if (
      templateId === 'valentine' ||
      templateId === 'tpl-valentine-velvet-05' ||
      baseTemplate.id === 'tpl-valentine-velvet-05' ||
      baseTemplate.liveDemoUrl === '/valentine'
    ) {
      return 'valentine';
    }
    if (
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
  const { cart, addToCart } = useCart();

  // Dynamic admin-managed template metadata and price
  const [liveTemplate, setLiveTemplate] = useState<Template>(baseTemplate);
  const [templatePrice, setTemplatePrice] = useState<number>(baseTemplate.price);

  useEffect(() => {
    fetch(`/api/templates/${encodeURIComponent(templateId)}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data) {
          setLiveTemplate((prev: Template) => ({ ...prev, ...data.data }));
          if (typeof data.data.price === 'number') {
            setTemplatePrice(data.data.price);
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

  // Load existing draft or cart item if in query params
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sp = new URLSearchParams(window.location.search);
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

  // Save Draft to Server Function
  const saveDraftToServer = async (overrideStatus?: string): Promise<string | null> => {
    setIsDraftSaving(true);
    setDraftSaveStatus('saving');
    try {
      const res = await fetch('/api/drafts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: draftId || undefined,
          templateId: baseTemplate.id,
          title: `${fields.names || baseTemplate.title} Invitation`,
          fields,
          design,
          customAudioUrl: fields.audioSource,
          customAudioTitle: fields.songTitle,
          status: overrideStatus || 'DRAFT',
        }),
      });
      const data = await res.json();
      if (data.success && data.draft) {
        setDraftId(data.draft.id);
        setDraftSaveStatus('saved');
        setHasUnsavedChanges(false);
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

  // Auto-save debounce effect (saves automatically every few seconds when changes occur)
  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const timer = setTimeout(() => {
      saveDraftToServer();
    }, 5000);
    return () => clearTimeout(timer);
  }, [fields, design, hasUnsavedChanges]);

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

  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [photoUploadError, setPhotoUploadError] = useState<string | null>(null);
  const [photoUploadSuccess, setPhotoUploadSuccess] = useState<string | null>(null);
  const [customPhotoUrlInput, setCustomPhotoUrlInput] = useState('');
  const [saveBannerMessage, setSaveBannerMessage] = useState<string | null>(null);
  const [genericUploadProgress, setGenericUploadProgress] = useState<Record<string, boolean>>({});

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
        '*'
      );
    } catch (e) { }
  };

  const focusPreviewSection = (
    section: string,
    meta?: { eventIndex?: number; eventName?: string; itemIndex?: number }
  ) => {
    const payload = { section, ...meta };
    lastFocusRef.current = payload;
    try {
      iframeRef.current?.contentWindow?.postMessage(
        { type: 'INK_IVORY_FOCUS_SECTION', payload },
        '*'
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
    if (templateKey === 'template-03') return '/template-03/couple.jpg';
    if (templateKey === 'date-planner') return '/images/date-planner/sunset-date.jpg';
    return '/images/birthday/profile.jpg';
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    focusPreviewSection('photo');

    // Instant, persistent local preview via Base64 Data URL (survives refresh and avoids dead blob: URLs)
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      if (dataUrl) {
        handleFieldChange('photoUrl', dataUrl);
        focusPreviewSection('photo');
      }
    };
    reader.readAsDataURL(file);

    try {
      setIsUploadingPhoto(true);
      setPhotoUploadError(null);
      setPhotoUploadSuccess(`Uploading "${file.name}"...`);

      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/upload/image', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to upload image');
      }

      handleFieldChange('photoUrl', data.url);
      focusPreviewSection('photo');
      setPhotoUploadSuccess(`✓ Photo uploaded & framed successfully!`);
      setTimeout(() => setPhotoUploadSuccess(null), 5000);
    } catch (err: any) {
      console.error('Photo upload error:', err);
      setPhotoUploadError(err.message || 'Upload failed. Please upload a JPG or PNG under 15MB.');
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

    // Instant, persistent local preview via Base64 Data URL
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      if (dataUrl) {
        applyUploadedUrl(dataUrl);
      }
    };
    reader.readAsDataURL(file);

    try {
      setPhotoUploadSuccess(`Uploading "${file.name}"...`);
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/upload/image', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to upload image');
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

  const handleManualSave = async () => {
    setIsDraftSaving(true);
    safeSessionSave(fields);
    postCustomUpdate(fields);
    await saveDraftToServer();
    setSaveBannerMessage('✓ Dates, photos and details saved & updated in preview!');
    setTimeout(() => setSaveBannerMessage(null), 5000);
  };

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

      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/upload/audio', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to upload audio');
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
    const params = new URLSearchParams();
    params.set('mode', 'demo');
    params.set('view', 'phone');
    params.set('auto', 'false');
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
      const namesList = (sourceFields.names || 'Riya & Aarav').split('&');
      const recipient = namesList[0]?.trim() || 'Riya';
      const sender = namesList[1]?.trim() || (sourceFields.host ? sourceFields.host.replace(/^Planned with love by\s*/i, '').trim() : 'Aarav');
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

    if (templateKey === 'template-05') {
      params.set('names', sourceFields.names || 'Arun Kumar & Meenakshi Priya');
      params.set('date', sourceFields.date || '25 – 26 January 2027');
      if (sourceFields.time) params.set('time', sourceFields.time);
      params.set('venue', sourceFields.venue || 'AVM Rajeswari Kalyana Mandapam');
      params.set('city', sourceFields.city || 'Chennai, Tamil Nadu');
      if (sourceFields.venueAddress) params.set('venueAddress', sourceFields.venueAddress);
      if (sourceFields.stayInfo) params.set('stayInfo', sourceFields.stayInfo);
      if (sourceFields.mapUrl) params.set('mapUrl', sourceFields.mapUrl);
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
      if (sourceFields.audioSource) params.set('audioSource', sourceFields.audioSource);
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
      return `/template-05.html?${params.toString()}`;
    }

    if (templateKey === 'template-04') {
      const parts = (sourceFields.names || 'Tara & Kabir').split(/&|\band\b/i).map((s) => s.trim());
      const bride = parts[0] || 'Tara';
      const groom = parts[1] || 'Kabir';
      params.set('names', sourceFields.names || 'Tara & Kabir');
      params.set('groom', groom);
      params.set('bride', bride);
      if (sourceFields.groomParents) params.set('groomParents', sourceFields.groomParents);
      if (sourceFields.brideParents) params.set('brideParents', sourceFields.brideParents);
      if (sourceFields.host) params.set('family', sourceFields.host);
      params.set('date', sourceFields.date || 'Saturday, 13 March 2027');
      if (sourceFields.time) params.set('time', sourceFields.time);
      params.set('venue', sourceFields.venue || 'The Grand Mahal, City Palace Road, Udaipur');
      params.set('city', sourceFields.city || 'Udaipur, Rajasthan');
      if (sourceFields.rsvp) params.set('whatsapp', sourceFields.rsvp);
      for (let i = 1; i <= 8; i++) {
        const evP = safeUrl(sourceFields[`evPhoto${i}`] || sourceFields.events?.[i - 1]?.photo);
        if (evP) params.set(`evPhoto${i}`, evP);
      }
      params.set('audioSource', sourceFields.audioSource || '/audio/mangal-rang.mp3');
      if (sourceFields.audioStartTime) params.set('audioStart', String(sourceFields.audioStartTime));
      return `/template-04.html?${params.toString()}`;
    }

    if (templateKey === 'template-03') {
      params.set('names', sourceFields.names || 'Karthik & Meenakshi');
      params.set('date', sourceFields.date || 'Sunday, 14 February 2027');
      if (sourceFields.time) params.set('time', sourceFields.time);
      params.set('venue', sourceFields.venue || 'Sri Meenakshi Sundareswarar Kalyana Mandapam, Madurai');
      params.set('city', sourceFields.city || 'Madurai, Tamil Nadu');
      if (sourceFields.host) params.set('family', sourceFields.host);
      if (sourceFields.brideParents) params.set('brideParents', sourceFields.brideParents);
      if (sourceFields.groomParents) params.set('groomParents', sourceFields.groomParents);
      for (let i = 1; i <= 8; i++) {
        const evP = safeUrl(sourceFields[`evPhoto${i}`] || sourceFields.events?.[i - 1]?.photo);
        if (evP) params.set(`evPhoto${i}`, evP);
      }
      if (sourceFields.audioSource) params.set('audioSource', sourceFields.audioSource);
      if (sourceFields.audioStartTime) params.set('audioStart', String(sourceFields.audioStartTime));
      return `/template-03.html?${params.toString()}`;
    }

    if (templateKey === 'template-02') {
      params.set('names', sourceFields.names || 'Arjun & Sia');
      params.set('date', sourceFields.date || 'Saturday, 13 February 2027');
      if (sourceFields.time) params.set('time', sourceFields.time);
      params.set('venue', sourceFields.venue || 'Rambagh Palace, Jaipur');
      params.set('city', sourceFields.city || 'Jaipur, Rajasthan');
      if (sourceFields.rsvp) params.set('rsvp', sourceFields.rsvp);
      for (let i = 1; i <= 8; i++) {
        const evP = safeUrl(sourceFields[`evPhoto${i}`] || sourceFields.events?.[i - 1]?.photo);
        if (evP) params.set(`evPhoto${i}`, evP);
      }
      if (sourceFields.audioSource) params.set('audioSource', sourceFields.audioSource);
      if (sourceFields.audioStartTime) params.set('audioStart', String(sourceFields.audioStartTime));
      return `/template-02.html?${params.toString()}`;
    }

    // Default: template-01
    params.set('names', sourceFields.names || 'Aarav & Riya');
    params.set('date', sourceFields.date || 'Friday, 18 December 2026');
    params.set('time', sourceFields.time || '5:00 PM Onwards');
    params.set('venue', sourceFields.venue || 'The Heritage Palace & Gardens');
    params.set('city', sourceFields.city || 'Jaipur, Rajasthan');
    if (sourceFields.brideParents) params.set('brideParents', sourceFields.brideParents);
    if (sourceFields.groomParents) params.set('groomParents', sourceFields.groomParents);
    for (let i = 1; i <= 8; i++) {
      const evP = safeUrl(sourceFields[`evPhoto${i}`] || sourceFields.events?.[i - 1]?.photo);
      if (evP) params.set(`evPhoto${i}`, evP);
    }
    if (sourceFields.audioSource) params.set('audioSource', sourceFields.audioSource);
    if (sourceFields.audioStartTime) params.set('audioStart', String(sourceFields.audioStartTime));
    return `/template-01?${params.toString()}`;
  };

  // Keep iframe URL stable per templateKey so live edits sync seamlessly without resetting entrance gates!
  const initialPreviewUrl = useMemo(() => {
    return buildPreviewUrl(fields);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templateKey]);

  const fullInvitationUrl = buildPreviewUrl(fields).replace('&mode=demo&view=phone&auto=false', '');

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

  return (
    <div className="w-full h-screen max-h-screen bg-[#F4EFE6] flex flex-col select-none overflow-hidden">
      {/* Top Studio Bar */}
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
              <h1 className="text-xs sm:text-sm font-serif italic text-[#8F6E3B] font-semibold truncate leading-tight max-w-[130px] xs:max-w-[180px] sm:max-w-xs md:max-w-md">
                {baseTemplate.title}
              </h1>
            </div>
            <p className="text-[10px] text-[#7A634E] hidden sm:block truncate">
              {baseTemplate.occasion} • Full Digital Invitation Suite &amp; Live Music Studio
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

          {/* Add to Cart / Update Cart Button */}
          <button
            onClick={async () => {
              setAddingToCart(true);
              try {
                const sp = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
                const cartItemId = sp?.get('cartItemId') || undefined;
                const savedDraftId = await saveDraftToServer('READY_TO_PUBLISH');
                addToCart(
                  { ...baseTemplate, ...liveTemplate, price: templatePrice, title: liveTemplate.title || baseTemplate.title },
                  fields,
                  design,
                  savedDraftId || draftId || undefined,
                  cartItemId
                );
                router.push('/cart');
              } catch (e) {
                console.error('Error adding to cart:', e);
                addToCart(
                  { ...baseTemplate, ...liveTemplate, price: templatePrice, title: liveTemplate.title || baseTemplate.title },
                  fields,
                  design,
                  draftId || undefined
                );
                router.push('/cart');
              } finally {
                setAddingToCart(false);
              }
            }}
            disabled={addingToCart}
            className="px-2.5 sm:px-5 py-1.5 sm:py-2 text-xs sm:text-[13px] font-semibold rounded-xl bg-gradient-to-r from-[#8F6E3B] via-[#A88347] to-[#8F6E3B] hover:opacity-95 text-white shadow-gold flex items-center gap-1 sm:gap-2 transition-all cursor-pointer transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 shrink-0"
          >
            {addingToCart ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span className="hidden sm:inline">Saving to Cart...</span>
                <span className="sm:hidden">Adding...</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-3.5 h-3.5 shrink-0 hidden xs:inline" />
                <span className="hidden sm:inline">Add to Cart</span>
                <span className="sm:hidden font-bold">Add</span>
                <span className="px-1.5 py-0.5 rounded bg-black/15 text-[10.5px] sm:text-xs font-bold leading-none">
                  ₹{templatePrice}
                </span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Mobile View Toggle Bar: Live Preview vs Customize Form */}
      <div className="md:hidden flex items-center justify-between px-3 py-2 bg-[#FAF7F2] border-b border-[#DFCEAF] gap-2 shrink-0">
        <div className="flex items-center gap-1.5 bg-[#EFE7D5]/80 p-1 rounded-xl flex-1 shadow-inner">
          <button
            type="button"
            onClick={() => setMobileView('preview')}
            className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              mobileView === 'preview'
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
            className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              mobileView === 'edit'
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
        <div className={`md:col-span-6 lg:col-span-7 bg-[#0B1220] p-3 sm:p-6 flex-col items-center justify-between h-full min-h-0 overflow-y-auto relative md:sticky md:top-0 ${
          mobileView === 'preview' ? 'flex' : 'hidden md:flex'
        }`}>
          {/* Header Status Badge */}
          <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#152136] border border-[#2B3A59] shadow-lg mb-3 z-10 text-xs font-semibold text-[#E7CEA0]">
            <Smartphone className="w-3.5 h-3.5 text-[#E5A842]" />
            <span>
              📱 Live Mobile Invitation • {templateKey.toUpperCase()} Real-Time Preview
            </span>
          </div>

          {/* SMARTPHONE MOCKUP */}
          <div className="flex flex-col items-center my-auto w-full">
            <div className="relative w-[320px] sm:w-[360px] h-[640px] sm:h-[680px] max-h-[70vh] rounded-[44px] border-[10px] border-[#181F2C] shadow-[0_25px_60px_rgba(0,0,0,0.95),0_0_35px_rgba(229,168,66,0.18)] bg-black overflow-hidden flex flex-col">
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

            {/* External Fullscreen Link */}
            <a
              href={fullInvitationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 px-4 py-1.5 rounded-full bg-[#1A263E] hover:bg-[#253552] border border-[#D6B477]/50 text-[#E7CEA0] hover:text-[#FFFDF7] text-xs font-manrope font-semibold flex items-center gap-1.5 shadow-md transition-all"
            >
              <span>Open Fullscreen Invitation ({fields.songTitle || 'Selected Song'})</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* Bottom status note */}
          <div className="mt-3 text-center">
            <p className="text-[11px] text-[#A7B5CC] flex items-center justify-center gap-1.5">
              <Sparkles className="w-3 h-3 text-[#E5A842]" />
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
        <div className={`md:col-span-6 lg:col-span-5 bg-white border-t md:border-t-0 md:border-l border-[#DFCEAF] flex-col h-full min-h-0 overflow-y-auto ${
          mobileView === 'edit' ? 'flex' : 'hidden md:flex'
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

          {/* TAB 1: DETAILS (DYNAMIC FOR TEMPLATE 1, 2, 3 & VALENTINE) */}
          {activeTab === 'text' && (
            <div className="p-4 sm:p-6 space-y-4 pb-36">
              <div className="text-xs text-[#7A634E] pb-2.5 border-b border-[#F2ECE0] flex flex-wrap items-center justify-between gap-2">
                <span>
                  Customize names, dates, venues &amp; photos. Editing any section automatically opens it on the left preview!
                </span>
                <button
                  type="button"
                  onClick={() => {
                    focusPreviewSection('photo');
                    document.getElementById('photo-framing-studio')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F5EEDB] hover:bg-[#EDE1C2] border border-[#DFCDB0] text-[#8F6E3B] text-[11px] font-semibold transition-colors cursor-pointer shrink-0"
                >
                  <Camera className="w-3 h-3" />
                  <span>Change Main Photo</span>
                </button>
              </div>

              {/* Template-Specific Form Fields */}
              {templateKey === 'valentine' ? (
                <>
                  {/* Valentine: Names & Hero */}
                  <div
                    onFocusCapture={() => focusPreviewSection('hero')}
                    className="space-y-4"
                  >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#8F6E3B] mb-1">
                        Your Name (Sender)
                      </label>
                      <input
                        type="text"
                        value={fields.names ? fields.names.split('&')[0]?.trim() : 'Aarav'}
                        onChange={(e) => {
                          const other = fields.names ? fields.names.split('&')[1]?.trim() || 'Riya' : 'Riya';
                          handleFieldChange('names', `${e.target.value} & ${other}`);
                        }}
                        placeholder="e.g. Aarav"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#8F6E3B] mb-1">
                        Their Name (Recipient)
                      </label>
                      <input
                        type="text"
                        value={fields.names ? fields.names.split('&')[1]?.trim() || '' : 'Riya'}
                        onChange={(e) => {
                          const first = fields.names ? fields.names.split('&')[0]?.trim() || 'Aarav' : 'Aarav';
                          handleFieldChange('names', `${first} & ${e.target.value}`);
                        }}
                        placeholder="e.g. Riya"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                      />
                    </div>
                  </div>

                  {/* Valentine: Proposal Date & Venue / Setting */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#8F6E3B] mb-1 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#B51F3B]" />
                        <span>Proposal / Valentine Date</span>
                      </label>
                      <input
                        type="text"
                        value={fields.date || '14 February 2026'}
                        onChange={(e) => handleFieldChange('date', e.target.value)}
                        placeholder="e.g. 14 February 2026"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#B51F3B]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#8F6E3B] mb-1 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#B51F3B]" />
                        <span>Romantic Setting / Location</span>
                      </label>
                      <input
                        type="text"
                        value={fields.venue || 'Our Favourite Memories'}
                        onChange={(e) => handleFieldChange('venue', e.target.value)}
                        placeholder="e.g. Our Favourite Memories"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#B51F3B]"
                      />
                    </div>
                  </div>

                  {/* Proposal Question Heading */}
                  <div>
                    <label className="block text-xs font-medium text-[#49341F] mb-1">
                      Proposal Question
                    </label>
                    <input
                      type="text"
                      value={fields.headline || 'Will You Be My Valentine?'}
                      onChange={(e) => handleFieldChange('headline', e.target.value)}
                      placeholder="e.g. Will You Be My Valentine?"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                    />
                  </div>

                  {/* Proposal Subtitle Message */}
                  <div>
                    <label className="block text-xs font-medium text-[#49341F] mb-1">
                      Proposal Subtitle / Love Note
                    </label>
                    <textarea
                      rows={2}
                      value={fields.message || ''}
                      onChange={(e) => handleFieldChange('message', e.target.value)}
                      placeholder="e.g. A little question from my heart to yours..."
                      className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                    />
                  </div>
                  </div>

                  {/* Wax-Sealed Love Letter Content */}
                  <div onFocusCapture={() => focusPreviewSection('letter')}>
                    <label className="block text-xs font-medium text-[#49341F] mb-1">
                      Wax-Sealed Love Letter Paragraph
                    </label>
                    <textarea
                      rows={4}
                      value={fields.letterMessage || 'From the very first moment you smiled at me, you brought a warmth into my world that I never knew I was missing.'}
                      onChange={(e) => handleFieldChange('letterMessage', e.target.value)}
                      placeholder="Write your personal love letter here..."
                      className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                    />
                  </div>

                  {/* Valentine Love Story Timeline & Dates */}
                  <div className="pt-3 border-t border-[#EFE7D5] space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#8F6E3B] uppercase tracking-wider">
                        <Calendar className="w-3.5 h-3.5 text-[#B51F3B]" />
                        <span>Our Love Story Timeline &amp; Dates</span>
                      </div>
                      <span className="text-[10px] text-[#B51F3B] font-semibold bg-[#FFF2ED] border border-[#F3D0C9] px-2 py-0.5 rounded-full">
                        5 Chapters
                      </span>
                    </div>
                    <p className="text-[11px] text-[#7A634E] leading-normal">
                      Click or edit any chapter to jump straight to it on the left preview and swap its photo!
                    </p>

                    <div className="space-y-3">
                      {(fields.story && fields.story.length > 0 ? fields.story : [
                        { title: 'The Day We Met', date: '14 February 2024', description: 'A quiet café, an accidental glance across the room, and a conversation that felt so effortlessly natural.' },
                        { title: 'Our First Conversation', date: '20 February 2024', description: 'Three hours melted away in minutes as we shared our favorite songs, secret dreams, and laughed.' },
                        { title: 'Our First Road Trip', date: '18 June 2024', description: 'Driving up the misty hill roads with the windows down, your hand in mine, realizing you are my home.' },
                        { title: 'The Little Everyday Things', date: '12 November 2024', description: 'Midnight ice cream runs, cooking dinners together that never went according to recipe.' },
                        { title: 'Today & All Our Tomorrows', date: fields.date || '14 February 2026', description: 'Standing right here, asking you the simplest and most profound question of my life.' },
                      ]).map((st, idx) => (
                        <div
                          key={idx}
                          onFocusCapture={() => focusPreviewSection('story', { itemIndex: idx })}
                          className="p-3 bg-[#FFFDFB] border border-[#F3D0C9] rounded-xl space-y-2 transition-colors focus-within:border-[#B51F3B]"
                        >
                          <div className="flex items-center justify-between pb-1 border-b border-[#F4E3DF]">
                            <span className="text-xs font-serif font-bold text-[#481321]">
                              Chapter {idx + 1}: {st.title}
                            </span>
                            <button
                              type="button"
                              onClick={() => focusPreviewSection('story', { itemIndex: idx })}
                              className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#FFF2ED] hover:bg-[#FBE2DB] text-[#B51F3B] border border-[#F3D0C9] cursor-pointer"
                            >
                              <Eye className="w-3 h-3" />
                              <span>Preview</span>
                            </button>
                          </div>
                          {renderItemPhotoUploader({
                            previewSrc: st.image || fields[`storyImg${idx + 1}`] || '/images/valentine/valentine-preview-card.jpg',
                            label: `Change Chapter ${idx + 1} Photo`,
                            progressKey: `story_${idx}`,
                            uploadFieldKey: `storyImg${idx + 1}`,
                            index: idx,
                            itemType: 'story',
                            onClear: st.image || fields[`storyImg${idx + 1}`]
                              ? () => {
                                  handleStoryChange(idx, 'image', '');
                                  handleFieldChange(`storyImg${idx + 1}` as any, '');
                                }
                              : undefined,
                          })}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[11px] font-medium text-[#49341F] mb-0.5">Chapter Title</label>
                              <input
                                type="text"
                                value={st.title}
                                onChange={(e) => handleStoryChange(idx, 'title', e.target.value)}
                                className="w-full px-2 py-1 text-xs rounded border border-[#DFCEAF] bg-white focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-[#B51F3B] mb-0.5 flex items-center gap-1">
                                <Calendar className="w-3 h-3 text-[#B51F3B]" />
                                <span>Milestone Date</span>
                              </label>
                              <input
                                type="text"
                                value={st.date}
                                onChange={(e) => handleStoryChange(idx, 'date', e.target.value)}
                                placeholder="e.g. 14 February 2024"
                                className="w-full px-2 py-1 text-xs rounded border border-[#DFCEAF] bg-white focus:outline-none font-medium text-[#481321]"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-[#49341F] mb-0.5">Memory Note</label>
                            <textarea
                              rows={2}
                              value={st.description || ''}
                              onChange={(e) => handleStoryChange(idx, 'description', e.target.value)}
                              className="w-full px-2 py-1 text-xs rounded border border-[#DFCEAF] bg-white focus:outline-none"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Valentine Gallery Photos */}
                  <div
                    onFocusCapture={() => focusPreviewSection('gallery', { itemIndex: 0 })}
                    className="pt-3 border-t border-[#EFE7D5] space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#8F6E3B] uppercase tracking-wider">
                        <Camera className="w-3.5 h-3.5 text-[#B51F3B]" />
                        <span>Polaroid Gallery Photos</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => focusPreviewSection('gallery', { itemIndex: 0 })}
                        className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#FFF2ED] hover:bg-[#FBE2DB] text-[#B51F3B] border border-[#F3D0C9] cursor-pointer"
                      >
                        <Eye className="w-3 h-3" />
                        <span>View Gallery</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {[0, 1, 2, 3, 4, 5].map((idx) => (
                        <div key={idx} onClick={() => focusPreviewSection('gallery', { itemIndex: idx })}>
                          {renderItemPhotoUploader({
                            previewSrc: fields[`galleryImg${idx + 1}`] || '/images/valentine/valentine-preview-card.jpg',
                            label: `Gallery Photo ${idx + 1}`,
                            progressKey: `gallery_${idx}`,
                            uploadFieldKey: `galleryImg${idx + 1}`,
                            index: idx,
                            itemType: 'gallery',
                            onClear: fields[`galleryImg${idx + 1}`]
                              ? () => handleFieldChange(`galleryImg${idx + 1}` as any, '')
                              : undefined,
                          })}
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : templateKey === 'birthday' ? (
                <>
                  {/* Birthday: Recipient & Sender Names + Hero */}
                  <div onFocusCapture={() => focusPreviewSection('hero')} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#8F6E3B] mb-1">
                        Birthday Star (Recipient Name)
                      </label>
                      <input
                        type="text"
                        value={fields.names ? fields.names.split('&')[0]?.trim() : 'Ananya'}
                        onChange={(e) => {
                          const other = fields.names ? fields.names.split('&')[1]?.trim() || 'Kabir' : 'Kabir';
                          handleFieldChange('names', `${e.target.value} & ${other}`);
                        }}
                        placeholder="e.g. Ananya"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#8F6E3B] mb-1">
                        From (Sender Name)
                      </label>
                      <input
                        type="text"
                        value={fields.names ? fields.names.split('&')[1]?.trim() || '' : 'Kabir'}
                        onChange={(e) => {
                          const first = fields.names ? fields.names.split('&')[0]?.trim() || 'Ananya' : 'Ananya';
                          handleFieldChange('names', `${first} & ${e.target.value}`);
                        }}
                        placeholder="e.g. Kabir"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                      />
                    </div>
                  </div>

                  {/* Birthday Date & Time */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#8F6E3B] mb-1 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#B62A42]" />
                        <span>Birthday Celebration Date</span>
                      </label>
                      <input
                        type="text"
                        value={fields.date || 'Saturday, 14 November 2026'}
                        onChange={(e) => handleFieldChange('date', e.target.value)}
                        placeholder="e.g. Saturday, 14 November 2026"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#B62A42]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#8F6E3B] mb-1 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#B62A42]" />
                        <span>Party Time / Hour</span>
                      </label>
                      <input
                        type="text"
                        value={fields.time || '7:00 PM Onwards'}
                        onChange={(e) => handleFieldChange('time', e.target.value)}
                        placeholder="e.g. 7:00 PM Onwards"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#B62A42]"
                      />
                    </div>
                  </div>

                  {/* Birthday Venue & City */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#49341F] mb-1 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#B62A42]" />
                        <span>Celebration Venue</span>
                      </label>
                      <input
                        type="text"
                        value={fields.venue || 'The Grand Champagne Terrace'}
                        onChange={(e) => handleFieldChange('venue', e.target.value)}
                        placeholder="e.g. The Grand Champagne Terrace"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#B62A42]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#49341F] mb-1">
                        City
                      </label>
                      <input
                        type="text"
                        value={fields.city || 'Mumbai'}
                        onChange={(e) => handleFieldChange('city', e.target.value)}
                        placeholder="e.g. Mumbai"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#B62A42]"
                      />
                    </div>
                  </div>

                  {/* Birthday Hero Heading */}
                  <div>
                    <label className="block text-xs font-medium text-[#49341F] mb-1">
                      Hero Script Heading
                    </label>
                    <input
                      type="text"
                      value={fields.headline || 'Birthday'}
                      onChange={(e) => handleFieldChange('headline', e.target.value)}
                      placeholder="e.g. Birthday"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                    />
                  </div>

                  {/* Birthday Heartfelt Message */}
                  <div>
                    <label className="block text-xs font-medium text-[#49341F] mb-1">
                      Hero Heartfelt Wish / Subtitle
                    </label>
                    <textarea
                      rows={2}
                      value={fields.message || 'To the one who makes life more special, may your day be as beautiful, kind and happy as you are.'}
                      onChange={(e) => handleFieldChange('message', e.target.value)}
                      placeholder="e.g. To the one who makes life more special..."
                      className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                    />
                  </div>
                  </div>

                  {/* Wax-Sealed Birthday Letter Content */}
                  <div onFocusCapture={() => focusPreviewSection('letter')}>
                    <label className="block text-xs font-medium text-[#49341F] mb-1">
                      Wax-Sealed Love Note / Birthday Letter
                    </label>
                    <textarea
                      rows={4}
                      value={fields.letterMessage || 'Today is all about celebrating you. I hope your life is always filled with laughter, beautiful memories, exciting adventures, and people who make you feel as special as you truly are. Never stop dreaming and smiling!'}
                      onChange={(e) => handleFieldChange('letterMessage', e.target.value)}
                      placeholder="Write your heartfelt birthday letter here..."
                      className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                    />
                  </div>

                  {/* Birthday Polaroid Memories & Dates */}
                  <div className="pt-3 border-t border-[#EFE7D5] space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#8F6E3B] uppercase tracking-wider">
                        <Calendar className="w-3.5 h-3.5 text-[#B62A42]" />
                        <span>Cherished Memories &amp; Dates</span>
                      </div>
                      <span className="text-[10px] text-[#B62A42] font-semibold bg-[#FFF3EE] border border-[#F4CFCA] px-2 py-0.5 rounded-full">
                        4 Memories
                      </span>
                    </div>
                    <p className="text-[11px] text-[#7A634E] leading-normal">
                      Click or edit any polaroid memory to preview it on the left and upload a custom photo!
                    </p>

                    <div className="space-y-3">
                      {(fields.memories && fields.memories.length > 0 ? fields.memories : [
                        { caption: "That spontaneous sunset walk where we couldn't stop laughing.", date: 'Spring Evening' },
                        { caption: 'Coffee dates that turn into hours of heartfelt conversations.', date: 'Autumn Days' },
                        { caption: 'Under fairy lights, celebrating how magical life can be with you.', date: 'December Magic' },
                        { caption: "Here's to another year of dreams, joy, and unforgettable stories.", date: 'Golden Hour' },
                      ]).map((mem, idx) => (
                        <div
                          key={idx}
                          onFocusCapture={() => focusPreviewSection('memory', { itemIndex: idx })}
                          className="p-3 bg-[#FFFDFB] border border-[#F4CFCA] rounded-xl space-y-2 transition-colors focus-within:border-[#B62A42]"
                        >
                          <div className="flex items-center justify-between pb-1 border-b border-[#F9E3DE]">
                            <span className="text-xs font-serif font-bold text-[#481321]">
                              Memory {idx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => focusPreviewSection('memory', { itemIndex: idx })}
                              className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#FFF3EE] hover:bg-[#FDE2DC] text-[#B62A42] border border-[#F4CFCA] cursor-pointer"
                            >
                              <Eye className="w-3 h-3" />
                              <span>Preview</span>
                            </button>
                          </div>
                          {renderItemPhotoUploader({
                            previewSrc: mem.image || fields[`memPhoto${idx + 1}`] || '/images/birthday/profile.jpg',
                            label: `Change Memory ${idx + 1} Photo`,
                            progressKey: `memory_${idx}`,
                            uploadFieldKey: `memPhoto${idx + 1}`,
                            index: idx,
                            itemType: 'memory',
                            onClear: mem.image || fields[`memPhoto${idx + 1}`]
                              ? () => {
                                  handleMemoryChange(idx, 'image', '');
                                  handleFieldChange(`memPhoto${idx + 1}` as any, '');
                                }
                              : undefined,
                          })}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[11px] font-semibold text-[#B62A42] mb-0.5 flex items-center gap-1">
                                <Calendar className="w-3 h-3 text-[#B62A42]" />
                                <span>Memory Date / Season</span>
                              </label>
                              <input
                                type="text"
                                value={mem.date}
                                onChange={(e) => handleMemoryChange(idx, 'date', e.target.value)}
                                placeholder="e.g. Spring Evening"
                                className="w-full px-2 py-1 text-xs rounded border border-[#DFCEAF] bg-white focus:outline-none font-medium text-[#481321]"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-medium text-[#49341F] mb-0.5">Polaroid Caption</label>
                              <input
                                type="text"
                                value={mem.caption || ''}
                                onChange={(e) => handleMemoryChange(idx, 'caption', e.target.value)}
                                className="w-full px-2 py-1 text-xs rounded border border-[#DFCEAF] bg-white focus:outline-none"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : templateKey === 'date-planner' ? (
                <>
                  {/* Date Planner: Recipient & Sender Names + Details */}
                  <div onFocusCapture={() => focusPreviewSection('hero')} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#8F6E3B] mb-1">
                        Recipient (Their Name)
                      </label>
                      <input
                        type="text"
                        value={fields.names ? fields.names.split('&')[0]?.trim() : 'Riya'}
                        onChange={(e) => {
                          const other = fields.names ? fields.names.split('&')[1]?.trim() || 'Aarav' : 'Aarav';
                          handleFieldChange('names', `${e.target.value} & ${other}`);
                        }}
                        placeholder="e.g. Riya"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#8F6E3B] mb-1">
                        Sender (Your Name)
                      </label>
                      <input
                        type="text"
                        value={fields.names ? fields.names.split('&')[1]?.trim() || '' : 'Aarav'}
                        onChange={(e) => {
                          const first = fields.names ? fields.names.split('&')[0]?.trim() || 'Riya' : 'Riya';
                          handleFieldChange('names', `${first} & ${e.target.value}`);
                        }}
                        placeholder="e.g. Aarav"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                      />
                    </div>
                  </div>

                  {/* Date Planner: Planned Date & Preferred Timing */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#8F6E3B] mb-1 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#B51F3B]" />
                        <span>Planned Date</span>
                      </label>
                      <input
                        type="text"
                        value={fields.date || 'Saturday, 14 February 2026'}
                        onChange={(e) => handleFieldChange('date', e.target.value)}
                        placeholder="e.g. Saturday, 14 February 2026"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#B51F3B]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#8F6E3B] mb-1 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#B51F3B]" />
                        <span>Preferred Timing</span>
                      </label>
                      <input
                        type="text"
                        value={fields.time || 'Evening (6:30 PM – 8:30 PM)'}
                        onChange={(e) => handleFieldChange('time', e.target.value)}
                        placeholder="e.g. Evening (6:30 PM – 8:30 PM)"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#B51F3B]"
                      />
                    </div>
                  </div>

                  {/* Romantic Setting / Location */}
                  <div>
                    <label className="block text-xs font-semibold text-[#8F6E3B] mb-1 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#B51F3B]" />
                      <span>Romantic Setting / Venue</span>
                    </label>
                    <input
                      type="text"
                      value={fields.venue || 'City Center & Romantic Dinner'}
                      onChange={(e) => handleFieldChange('venue', e.target.value)}
                      placeholder="e.g. City Center & Romantic Dinner"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#B51F3B]"
                    />
                  </div>

                  {/* Eyebrow Tag */}
                  <div>
                    <label className="block text-xs font-medium text-[#49341F] mb-1">
                      Eyebrow Tag
                    </label>
                    <input
                      type="text"
                      value={fields.eyebrow || "LET'S PLAN"}
                      onChange={(e) => handleFieldChange('eyebrow', e.target.value)}
                      placeholder="e.g. LET'S PLAN"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                    />
                  </div>

                  {/* Planner Hero Heading */}
                  <div>
                    <label className="block text-xs font-medium text-[#49341F] mb-1">
                      Main Heading
                    </label>
                    <input
                      type="text"
                      value={fields.headline || 'Our Perfect Date ♡'}
                      onChange={(e) => handleFieldChange('headline', e.target.value)}
                      placeholder="e.g. Our Perfect Date ♡"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                    />
                  </div>

                  {/* Planner Description / Message */}
                  <div>
                    <label className="block text-xs font-medium text-[#49341F] mb-1">
                      Invitation Subtitle &amp; Message
                    </label>
                    <textarea
                      rows={2}
                      value={fields.message || "Tell me what you'd love most, and I'll plan every detail for an unforgettable time together."}
                      onChange={(e) => handleFieldChange('message', e.target.value)}
                      placeholder="e.g. Tell me what you'd love most..."
                      className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                    />
                  </div>
                  </div>

                  {/* Opening Love Note */}
                  <div onFocusCapture={() => focusPreviewSection('letter')}>
                    <label className="block text-xs font-medium text-[#49341F] mb-1">
                      Love Note in Envelope
                    </label>
                    <textarea
                      rows={3}
                      value={fields.letterMessage || 'Every moment with you is special. Let\'s make another unforgettable memory together.'}
                      onChange={(e) => handleFieldChange('letterMessage', e.target.value)}
                      placeholder="Write your sweet message here..."
                      className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                    />
                  </div>

                  {/* Secondary Romantic Corner Photo */}
                  <div onFocusCapture={() => focusPreviewSection('hero')} className="space-y-1.5 pt-2">
                    <label className="block text-xs font-semibold text-[#8F6E3B]">
                      Floating Corner Photo (Rose / Candle Moment)
                    </label>
                    {renderItemPhotoUploader({
                      previewSrc: fields.venuePhoto || '/images/date-planner/rose-candle.png',
                      label: 'Change Corner Photo',
                      progressKey: 'venuePhoto',
                      uploadFieldKey: 'venuePhoto',
                      onClear: fields.venuePhoto ? () => handleFieldChange('venuePhoto', '') : undefined,
                    })}
                  </div>
                </>
              ) : templateKey === 'template-03' ? (
                <>
                  {/* Template 3: South Indian Temple Wedding */}
                  <div onFocusCapture={() => focusPreviewSection('hero')}>
                    <label className="block text-xs font-semibold text-[#8F6E3B] mb-1">
                      Couple&apos;s Names (Groom &amp; Bride)
                    </label>
                    <input
                      type="text"
                      value={fields.names || 'Karthik & Meenakshi'}
                      onChange={(e) => handleFieldChange('names', e.target.value)}
                      placeholder="e.g. Karthik & Meenakshi"
                      className="w-full px-3.5 py-2.5 text-sm font-serif font-medium rounded-lg border border-[#A77B35]/50 bg-white focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                    />
                  </div>

                  <div onFocusCapture={() => focusPreviewSection('details')} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#8F6E3B] mb-1 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#A77B35]" />
                        <span>Muhurtham Date</span>
                      </label>
                      <input
                        type="text"
                        value={fields.date || 'Sunday, 14 February 2027'}
                        onChange={(e) => handleFieldChange('date', e.target.value)}
                        placeholder="e.g. Sunday, 14 February 2027"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#8F6E3B] mb-1 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#A77B35]" />
                        <span>Muhurtham Time</span>
                      </label>
                      <input
                        type="text"
                        value={fields.time || '6:15 AM – 7:45 AM (Muhurtham)'}
                        onChange={(e) => handleFieldChange('time', e.target.value)}
                        placeholder="e.g. 6:15 AM – 7:45 AM"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#49341F] mb-1 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#A77B35]" />
                        <span>Kalyana Mandapam Venue</span>
                      </label>
                      <input
                        type="text"
                        value={fields.venue || 'Sri Meenakshi Sundareswarar Kalyana Mandapam, Madurai'}
                        onChange={(e) => handleFieldChange('venue', e.target.value)}
                        placeholder="e.g. Sri Meenakshi Sundareswarar Kalyana Mandapam"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#49341F] mb-1">
                        Kalyana Mandapam City
                      </label>
                      <input
                        type="text"
                        value={fields.city || 'Madurai, Tamil Nadu'}
                        onChange={(e) => handleFieldChange('city', e.target.value)}
                        placeholder="e.g. Madurai, Tamil Nadu"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                      />
                    </div>
                  </div>
                  </div>

                  {/* Template 3: Celebration Functions / Auspicious Events */}
                  <div className="pt-3 border-t border-[#EFE7D5] space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#8F6E3B] uppercase tracking-wider">
                        <Calendar className="w-3.5 h-3.5 text-[#A77B35]" />
                        <span>Sacred Festivities &amp; Muhurtham</span>
                      </div>
                      <span className="text-[10px] text-[#A77B35] font-semibold bg-[#F5EEDB] border border-[#DFCDB0] px-2 py-0.5 rounded-full">
                        {(fields.events && fields.events.length) || 4} Events
                      </span>
                    </div>

                    <div className="space-y-3">
                      {(fields.events && fields.events.length > 0 ? fields.events : [
                        { name: 'Nalangu', icon: 'nalangu', date: 'Friday, 12 February 2027', time: '10:00 AM', venue: 'Family ancestral home, Madurai' },
                        { name: 'Jaanavasam', icon: 'jaanavasam', date: 'Saturday, 13 February 2027', time: '5:30 PM', venue: 'Sri Meenakshi Kalyana Mandapam, Madurai' },
                        { name: 'Muhurtham', icon: 'muhurtham', date: 'Sunday, 14 February 2027', time: '6:00 AM – 7:30 AM', venue: 'Sri Meenakshi Sundareswarar Kalyana Mandapam, Madurai' },
                        { name: 'Reception', icon: 'reception', date: 'Sunday, 14 February 2027', time: '7:00 PM Onwards', venue: 'Heritage Royal Hall, Madurai' },
                      ]).map((ev, idx) => (
                        <div
                          key={idx}
                          onFocusCapture={() =>
                            focusPreviewSection('event', { eventIndex: idx, eventName: ev.name || '' })
                          }
                          className="p-3 bg-[#FAF7F0] border border-[#E4D8BA] rounded-xl space-y-2 transition-colors focus-within:border-[#A77B35]"
                        >
                          <div className="flex items-center justify-between pb-1 border-b border-[#EFE7D5]">
                            <span className="text-xs font-serif font-bold text-[#2C2114]">
                              {idx + 1}. {ev.name}
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  focusPreviewSection('event', { eventIndex: idx, eventName: ev.name || '' })
                                }
                                className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F5EEDB] hover:bg-[#EDE1C2] text-[#8F6E3B] border border-[#DFCDB0] cursor-pointer"
                              >
                                <Eye className="w-3 h-3" />
                                <span>Preview</span>
                              </button>
                              {fields.events && fields.events.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveEvent(idx)}
                                  className="text-red-500 hover:text-red-700 p-0.5 rounded"
                                  title="Remove function"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                          {renderItemPhotoUploader({
                            previewSrc:
                              ev.photo ||
                              fields[`evPhoto${idx + 1}`] ||
                              `/images/templates/traditional-south-indian/ev${Math.min(idx + 1, 4)}.jpg`,
                            label: `Change ${ev.name || `Event ${idx + 1}`} Photo`,
                            progressKey: `event_${idx}`,
                            uploadFieldKey: `evPhoto${idx + 1}`,
                            index: idx,
                            itemType: 'event',
                            onClear:
                              ev.photo || fields[`evPhoto${idx + 1}`]
                                ? () => {
                                    handleEventChange(idx, 'photo', '');
                                    handleFieldChange(`evPhoto${idx + 1}` as any, '');
                                  }
                                : undefined,
                          })}
                          <div>
                            <label className="block text-[11px] font-medium text-[#49341F] mb-0.5">Function Name</label>
                            <input
                              type="text"
                              value={ev.name}
                              onChange={(e) => handleEventChange(idx, 'name', e.target.value)}
                              className="w-full px-2 py-1 text-xs rounded border border-[#DFCEAF] bg-white focus:outline-none"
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
                                onChange={(e) => handleEventChange(idx, 'date', e.target.value)}
                                className="w-full px-2 py-1 text-xs rounded border border-[#DFCEAF] bg-white focus:outline-none font-medium"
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
                                onChange={(e) => handleEventChange(idx, 'time', e.target.value)}
                                className="w-full px-2 py-1 text-xs rounded border border-[#DFCEAF] bg-white focus:outline-none"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-[#49341F] mb-0.5">Temple / Mandapam Venue</label>
                            <input
                              type="text"
                              value={ev.venue || ev.where || ''}
                              onChange={(e) => handleEventChange(idx, 'venue', e.target.value)}
                              className="w-full px-2 py-1 text-xs rounded border border-[#DFCEAF] bg-white focus:outline-none"
                            />
                          </div>
                        </div>
                      ))}

                      <button
                        type="button"
                        onClick={handleAddEvent}
                        className="w-full py-2 px-3 border border-dashed border-[#A77B35] rounded-xl text-xs font-medium text-[#8F6E3B] hover:bg-[#FAF7F0] flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Celebration Function</span>
                      </button>
                    </div>
                  </div>

                  <div onFocusCapture={() => focusPreviewSection('family')} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <div>
                      <label className="block text-[11px] font-medium text-[#49341F] mb-1">
                        Groom&apos;s Parents
                      </label>
                      <input
                        type="text"
                        value={fields.groomParents || 'Smt. Kalyani & Shri Sundaram'}
                        onChange={(e) => handleFieldChange('groomParents', e.target.value)}
                        placeholder="Smt. Kalyani & Shri Sundaram"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#49341F] mb-1">
                        Bride&apos;s Parents
                      </label>
                      <input
                        type="text"
                        value={fields.brideParents || 'Smt. Saraswathi & Shri Ramanathan'}
                        onChange={(e) => handleFieldChange('brideParents', e.target.value)}
                        placeholder="Smt. Saraswathi & Shri Ramanathan"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#49341F] mb-1">
                      Family &amp; Host Lineages
                    </label>
                    <input
                      type="text"
                      value={fields.host || 'Sundaram & Kalyani / Ramanathan & Saraswathi Families'}
                      onChange={(e) => handleFieldChange('host', e.target.value)}
                      placeholder="e.g. Sundaram & Kalyani Families"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#49341F] mb-1">
                      Invitation Blessings Message
                    </label>
                    <textarea
                      rows={3}
                      value={fields.message || ''}
                      onChange={(e) => handleFieldChange('message', e.target.value)}
                      placeholder="Invitation message..."
                      className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                    />
                  </div>
                  </div>
                </>
              ) : templateKey === 'template-05' ? (
                <>
                  {/* Template 5: Arun & Meenakshi Traditional South Indian Wedding */}
                  <div onFocusCapture={() => focusPreviewSection('hero')}>
                    <label className="block text-xs font-semibold text-[#8F6E3B] mb-1">
                      Couple&apos;s Names (Groom &amp; Bride)
                    </label>
                    <input
                      type="text"
                      value={fields.names || 'Arun Kumar & Meenakshi Priya'}
                      onChange={(e) => handleFieldChange('names', e.target.value)}
                      placeholder="e.g. Arun Kumar & Meenakshi Priya"
                      className="w-full px-3.5 py-2.5 text-sm font-serif font-medium rounded-lg border border-[#A77B35]/50 bg-white focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                    />
                  </div>

                  <div onFocusCapture={() => focusPreviewSection('details')} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#8F6E3B] mb-1 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#A77B35]" />
                        <span>Wedding Dates</span>
                      </label>
                      <input
                        type="text"
                        value={fields.date || '25 – 26 January 2027'}
                        onChange={(e) => handleFieldChange('date', e.target.value)}
                        placeholder="25 – 26 January 2027"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#8F6E3B] mb-1 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#A77B35]" />
                        <span>Muhurtham Time</span>
                      </label>
                      <input
                        type="text"
                        value={fields.time || '9:00 AM Onwards'}
                        onChange={(e) => handleFieldChange('time', e.target.value)}
                        placeholder="9:00 AM Onwards"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#49341F] mb-1">
                        Kalyana Mandapam (Venue)
                      </label>
                      <input
                        type="text"
                        value={fields.venue || 'AVM Rajeswari Kalyana Mandapam'}
                        onChange={(e) => handleFieldChange('venue', e.target.value)}
                        placeholder="AVM Rajeswari Kalyana Mandapam"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#49341F] mb-1">
                        City &amp; State
                      </label>
                      <input
                        type="text"
                        value={fields.city || 'Chennai, Tamil Nadu'}
                        onChange={(e) => handleFieldChange('city', e.target.value)}
                        placeholder="Chennai, Tamil Nadu"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                      />
                    </div>
                  </div>
                  </div>

                  <div onFocusCapture={() => focusPreviewSection('family')} className="pt-3 border-t border-[#EFE7D5] space-y-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#8F6E3B] uppercase tracking-wider">
                      <Heart className="w-3.5 h-3.5 text-[#A77B35]" />
                      <span>Family Hosts &amp; Parents</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium text-[#49341F] mb-1">
                          Groom&apos;s Parents
                        </label>
                        <input
                          type="text"
                          value={fields.groomParents || 'Sri. R. Ramesh & Smt. Latha Ramesh'}
                          onChange={(e) => handleFieldChange('groomParents', e.target.value)}
                          placeholder="Sri. R. Ramesh & Smt. Latha Ramesh"
                          className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#49341F] mb-1">
                          Bride&apos;s Parents
                        </label>
                        <input
                          type="text"
                          value={fields.brideParents || 'Sri. K. Subramanian & Smt. Deepa Subramanian'}
                          onChange={(e) => handleFieldChange('brideParents', e.target.value)}
                          placeholder="Sri. K. Subramanian & Smt. Deepa Subramanian"
                          className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#49341F] mb-1">
                        Tamil Blessing Header
                      </label>
                      <input
                        type="text"
                        value={fields.tamilBlessing || 'ஸ்ரீ கணேசாய நமஹ'}
                        onChange={(e) => handleFieldChange('tamilBlessing', e.target.value)}
                        placeholder="ஸ்ரீ கணேசாய நமஹ"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#49341F] mb-1">
                        Tamil Tagline
                      </label>
                      <input
                        type="text"
                        value={fields.tamilTagline || 'இரு இதயங்கள், ஒரு பயணம்'}
                        onChange={(e) => handleFieldChange('tamilTagline', e.target.value)}
                        placeholder="இரு இதயங்கள், ஒரு பயணம்"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#49341F] mb-1">
                      English Tagline
                    </label>
                    <input
                      type="text"
                      value={fields.eyebrow || 'Two hearts, one journey'}
                      onChange={(e) => handleFieldChange('eyebrow', e.target.value)}
                      placeholder="Two hearts, one journey"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#49341F] mb-1">
                      Closing Blessing
                    </label>
                    <input
                      type="text"
                      value={fields.closingBlessing || 'வாழ்க வளமுடன்'}
                      onChange={(e) => handleFieldChange('closingBlessing', e.target.value)}
                      placeholder="வாழ்க வளமுடன்"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                    />
                  </div>

                  {/* Ceremony & Key Feature Photos */}
                  <div className="pt-3 border-t border-[#EFE7D5] space-y-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#8F6E3B] uppercase tracking-wider">
                      <Camera className="w-3.5 h-3.5 text-[#A77B35]" />
                      <span>Ceremony &amp; Feature Photos (Replaceable)</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {/* Rings Photo */}
                      <div
                        onClick={() => focusPreviewSection('ringsPhoto')}
                        onFocusCapture={() => focusPreviewSection('ringsPhoto')}
                        className="p-2.5 bg-[#FAF7F0] border border-[#DFCEAF] rounded-xl space-y-2"
                      >
                        <span className="text-[11px] font-bold text-[#49341F] block">Ring Ceremony</span>
                        <div className="w-full h-24 rounded-lg overflow-hidden border border-[#DFCEAF] bg-[#EFE7D5]/40 relative">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={fields.ringsPhoto || '/images/templates/traditional-south-indian/rings.jpg'}
                            alt="Ring Ceremony"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <label className="cursor-pointer text-xs font-semibold px-2 py-1.5 bg-[#A77B35] hover:bg-[#8F6E3B] text-white rounded-lg flex items-center justify-center gap-1 transition-all">
                          {genericUploadProgress['ringsPhoto'] ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Uploading...</span>
                            </>
                          ) : (
                            <>
                              <Upload className="w-3.5 h-3.5" />
                              <span>Replace Photo</span>
                            </>
                          )}
                          <input
                            type="file"
                            accept="image/*"
                            disabled={genericUploadProgress['ringsPhoto']}
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) handleGenericImageUpload('ringsPhoto', f);
                            }}
                            className="hidden"
                          />
                        </label>
                      </div>

                      {/* Mandapam / Venue Photo */}
                      <div
                        onClick={() => focusPreviewSection('venuePhoto')}
                        onFocusCapture={() => focusPreviewSection('venuePhoto')}
                        className="p-2.5 bg-[#FAF7F0] border border-[#DFCEAF] rounded-xl space-y-2"
                      >
                        <span className="text-[11px] font-bold text-[#49341F] block">Kalyana Mandapam</span>
                        <div className="w-full h-24 rounded-lg overflow-hidden border border-[#DFCEAF] bg-[#EFE7D5]/40 relative">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={fields.venuePhoto || '/images/templates/traditional-south-indian/venue.jpg'}
                            alt="Mandapam Venue"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <label className="cursor-pointer text-xs font-semibold px-2 py-1.5 bg-[#A77B35] hover:bg-[#8F6E3B] text-white rounded-lg flex items-center justify-center gap-1 transition-all">
                          {genericUploadProgress['venuePhoto'] ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Uploading...</span>
                            </>
                          ) : (
                            <>
                              <Upload className="w-3.5 h-3.5" />
                              <span>Replace Photo</span>
                            </>
                          )}
                          <input
                            type="file"
                            accept="image/*"
                            disabled={genericUploadProgress['venuePhoto']}
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) handleGenericImageUpload('venuePhoto', f);
                            }}
                            className="hidden"
                          />
                        </label>
                      </div>

                      {/* Closing Photo */}
                      <div
                        onClick={() => focusPreviewSection('endPhoto')}
                        onFocusCapture={() => focusPreviewSection('endPhoto')}
                        className="p-2.5 bg-[#FAF7F0] border border-[#DFCEAF] rounded-xl space-y-2"
                      >
                        <span className="text-[11px] font-bold text-[#49341F] block">Farewell &amp; Blessing</span>
                        <div className="w-full h-24 rounded-lg overflow-hidden border border-[#DFCEAF] bg-[#EFE7D5]/40 relative">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={fields.endPhoto || '/images/templates/traditional-south-indian/end.jpg'}
                            alt="Closing Ceremony"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <label className="cursor-pointer text-xs font-semibold px-2 py-1.5 bg-[#A77B35] hover:bg-[#8F6E3B] text-white rounded-lg flex items-center justify-center gap-1 transition-all">
                          {genericUploadProgress['endPhoto'] ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Uploading...</span>
                            </>
                          ) : (
                            <>
                              <Upload className="w-3.5 h-3.5" />
                              <span>Replace Photo</span>
                            </>
                          )}
                          <input
                            type="file"
                            accept="image/*"
                            disabled={genericUploadProgress['endPhoto']}
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) handleGenericImageUpload('endPhoto', f);
                            }}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Celebrations Schedule */}
                  <div className="pt-3 border-t border-[#EFE7D5] space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#8F6E3B] uppercase tracking-wider">
                        Celebrations Schedule (4 Events)
                      </span>
                    </div>

                    <div className="space-y-3">
                      {(fields.events || [
                        { name: 'Nalangu', icon: 'haldi', date: '25 January 2027', time: '10:00 AM', venue: 'AVM Rajeswari Kalyana Mandapam', description: 'Turmeric, sandalwood paste and playful games — a joyful, traditional beginning for the bride and groom.' },
                        { name: 'Mapillai Azhaippu', icon: 'mehendi', date: '25 January 2027', time: '6:00 PM', venue: 'AVM Rajeswari Kalyana Mandapam', description: 'The groom is welcomed with warmth and aarti, as both families come together to begin the celebrations.' },
                        { name: 'Muhurtham', icon: 'wedding', date: '26 January 2027', time: '9:00 AM', venue: 'AVM Rajeswari Kalyana Mandapam', description: 'The sacred moment: the thaali, the saptapadi and the blessings of everyone we hold dear.' },
                        { name: 'Reception', icon: 'reception', date: '26 January 2027', time: '7:00 PM', venue: 'AVM Rajeswari Kalyana Mandapam', description: 'An evening of warm wishes, happy conversations, photographs and celebration with everyone we love.' },
                      ]).map((ev: any, idx: number) => {
                        const defaultImg = `/images/templates/traditional-south-indian/ev${idx + 1}.jpg`;
                        const currentImg = ev.photo || fields[`evPhoto${idx + 1}`] || defaultImg;
                        const isUploadingThisEvent = !!genericUploadProgress[`event_${idx}`];

                        return (
                          <div
                            key={idx}
                            onFocusCapture={() =>
                              focusPreviewSection('event', { eventIndex: idx, eventName: ev.name || '' })
                            }
                            className="p-3 bg-[#FAF7F0] border border-[#DFCEAF] rounded-xl space-y-2.5 transition-colors focus-within:border-[#A77B35]"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-bold text-[#2C2114]">
                                {idx + 1}. {ev.name || `Event ${idx + 1}`}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  focusPreviewSection('event', { eventIndex: idx, eventName: ev.name || '' })
                                }
                                className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F5EEDB] hover:bg-[#EDE1C2] text-[#8F6E3B] border border-[#DFCDB0] cursor-pointer"
                              >
                                <Eye className="w-3 h-3" />
                                <span>Preview</span>
                              </button>
                            </div>
                            <div className="flex items-center gap-3">
                              <div className="w-16 h-16 rounded-lg overflow-hidden border border-[#DFCEAF] bg-[#EFE7D5]/40 flex-shrink-0 relative">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={currentImg}
                                  alt={ev.name || `Event ${idx + 1}`}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="flex-1 min-w-0">
                                <label className="cursor-pointer inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 bg-[#A77B35] hover:bg-[#8F6E3B] text-white rounded-lg transition-all shadow-xs">
                                  {isUploadingThisEvent ? (
                                    <>
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                      <span>Uploading...</span>
                                    </>
                                  ) : (
                                    <>
                                      <Camera className="w-3.5 h-3.5" />
                                      <span>Replace {ev.name || `Event ${idx + 1}`} Photo</span>
                                    </>
                                  )}
                                  <input
                                    type="file"
                                    accept="image/*"
                                    disabled={isUploadingThisEvent}
                                    onChange={(e) => {
                                      const f = e.target.files?.[0];
                                      if (f) handleGenericImageUpload(`evPhoto${idx + 1}`, f, idx);
                                    }}
                                    className="hidden"
                                  />
                                </label>
                                <p className="text-[10px] text-[#7A634E] mt-1">Replace card illustration with your own celebration photo</p>
                              </div>
                            </div>

                            <input
                              type="text"
                              value={ev.name || ''}
                              onChange={(e) => handleEventChange(idx, 'name', e.target.value)}
                              placeholder="Event Title"
                              className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                            />
                            <div className="grid grid-cols-2 gap-2">
                              <input
                                type="text"
                                value={ev.date || ''}
                                onChange={(e) => handleEventChange(idx, 'date', e.target.value)}
                                placeholder="Date"
                                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                              />
                              <input
                                type="text"
                                value={ev.time || ''}
                                onChange={(e) => handleEventChange(idx, 'time', e.target.value)}
                                placeholder="Time"
                                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                              />
                            </div>
                            <input
                              type="text"
                              value={ev.venue || ''}
                              onChange={(e) => handleEventChange(idx, 'venue', e.target.value)}
                              placeholder="Venue"
                              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                            />
                            <textarea
                              rows={2}
                              value={ev.description || ''}
                              onChange={(e) => handleEventChange(idx, 'description', e.target.value)}
                              placeholder="Event Description..."
                              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Our Love Story (5 Milestones) */}
                  <div className="pt-3 border-t border-[#EFE7D5] space-y-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#8F6E3B] uppercase tracking-wider">
                      <Heart className="w-3.5 h-3.5 text-[#A77B35]" />
                      <span>Our Love Story (5 Milestones)</span>
                    </div>

                    <div className="space-y-3">
                      {[
                        { num: 1, title: 'One match away', sub: 'from forever', desc: 'A little swipe, a matrimony match, and two cities suddenly felt a little closer. Chennai met Bengaluru, and a simple hello began a story neither had planned but both were ready to discover.' },
                        { num: 2, title: 'A message that stayed', sub: 'hello, from a screen', desc: 'A first message turned into easy conversation, and a smile every time the phone lit up.' },
                        { num: 3, title: 'Chennai to Bengaluru', sub: 'one call at a time', desc: 'Different cities, busy days, and conversations that never seemed long enough. With every call and every shared laugh, the miles mattered a little less.' },
                        { num: 4, title: 'Oh Manapenne!', sub: 'a first hello', desc: 'A warm welcome, a little nervousness, filter coffee, and smiles that said more than words. The first meeting made the possibility of a shared future feel wonderfully real.' },
                        { num: 5, title: 'Nichayathartham', sub: 'a promise made', desc: 'With blessings from both families, a promise was celebrated and the next chapter began to take shape with joy, tradition, and hearts full of hope.' },
                      ].map((st) => {
                        const i = st.num;
                        const defaultImg = `/images/templates/traditional-south-indian/story${i}.jpg`;
                        const currentImg = fields[`storyImg${i}`] || defaultImg;
                        const isUploadingStory = !!genericUploadProgress[`storyImg${i}`];

                        return (
                          <div
                            key={i}
                            onFocusCapture={() => focusPreviewSection('story', { itemIndex: i - 1 })}
                            className="p-3 bg-[#FAF7F0] border border-[#DFCEAF] rounded-xl space-y-2.5 transition-colors focus-within:border-[#A77B35]"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-bold text-[#8F6E3B]">Milestone {i}</span>
                              <button
                                type="button"
                                onClick={() => focusPreviewSection('story', { itemIndex: i - 1 })}
                                className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F5EEDB] hover:bg-[#EDE1C2] text-[#8F6E3B] border border-[#DFCDB0] cursor-pointer"
                              >
                                <Eye className="w-3 h-3" />
                                <span>Preview</span>
                              </button>
                            </div>

                            <div className="flex items-center gap-3">
                              <div className="w-16 h-16 rounded-lg overflow-hidden border border-[#DFCEAF] bg-[#EFE7D5]/40 flex-shrink-0 relative">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={currentImg}
                                  alt={`Milestone ${i}`}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="flex-1 min-w-0">
                                <label className="cursor-pointer inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 bg-[#A77B35] hover:bg-[#8F6E3B] text-white rounded-lg transition-all shadow-xs">
                                  {isUploadingStory ? (
                                    <>
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                      <span>Uploading...</span>
                                    </>
                                  ) : (
                                    <>
                                      <Camera className="w-3.5 h-3.5" />
                                      <span>Replace Story Photo</span>
                                    </>
                                  )}
                                  <input
                                    type="file"
                                    accept="image/*"
                                    disabled={isUploadingStory}
                                    onChange={(e) => {
                                      const f = e.target.files?.[0];
                                      if (f) handleGenericImageUpload(`storyImg${i}`, f);
                                    }}
                                    className="hidden"
                                  />
                                </label>
                                <p className="text-[10px] text-[#7A634E] mt-1">Replace milestone memory image</p>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[10px] font-medium text-[#7A634E] mb-0.5">Title</label>
                                <input
                                  type="text"
                                  value={fields[`storyTitle${i}`] !== undefined ? fields[`storyTitle${i}`] : st.title}
                                  onChange={(e) => handleFieldChange(`storyTitle${i}`, e.target.value)}
                                  placeholder="Milestone Title"
                                  className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-medium text-[#7A634E] mb-0.5">Subtitle / Tagline</label>
                                <input
                                  type="text"
                                  value={fields[`storySub${i}`] !== undefined ? fields[`storySub${i}`] : st.sub}
                                  onChange={(e) => handleFieldChange(`storySub${i}`, e.target.value)}
                                  placeholder="Subtitle"
                                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                                />
                              </div>
                            </div>

                            <div>
                              <label className="block text-[10px] font-medium text-[#7A634E] mb-0.5">Story Details</label>
                              <textarea
                                rows={2}
                                value={fields[`storyDesc${i}`] !== undefined ? fields[`storyDesc${i}`] : st.desc}
                                onChange={(e) => handleFieldChange(`storyDesc${i}`, e.target.value)}
                                placeholder="Write about this moment..."
                                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              ) : templateKey === 'template-02' ? (
                <>
                  {/* Template 2: Arjun & Sia Royal Heritage */}
                  <div onFocusCapture={() => focusPreviewSection('hero')}>
                    <label className="block text-xs font-semibold text-[#8F6E3B] mb-1">
                      Couple&apos;s Names
                    </label>
                    <input
                      type="text"
                      value={fields.names || 'Arjun & Sia'}
                      onChange={(e) => handleFieldChange('names', e.target.value)}
                      placeholder="e.g. Arjun & Sia"
                      className="w-full px-3.5 py-2.5 text-sm font-serif font-medium rounded-lg border border-[#A77B35]/50 bg-white focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                    />
                  </div>

                  <div onFocusCapture={() => focusPreviewSection('details')} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#8F6E3B] mb-1 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#A77B35]" />
                        <span>Wedding Date</span>
                      </label>
                      <input
                        type="text"
                        value={fields.date || 'Saturday, 13 February 2027'}
                        onChange={(e) => handleFieldChange('date', e.target.value)}
                        placeholder="e.g. Saturday, 13 February 2027"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#8F6E3B] mb-1 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#A77B35]" />
                        <span>Muhurat / Time</span>
                      </label>
                      <input
                        type="text"
                        value={fields.time || '7:30 PM Onwards'}
                        onChange={(e) => handleFieldChange('time', e.target.value)}
                        placeholder="e.g. 7:30 PM Onwards"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#49341F] mb-1 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#A77B35]" />
                        <span>Royal Palace Venue</span>
                      </label>
                      <input
                        type="text"
                        value={fields.venue || 'Rambagh Palace, Jaipur'}
                        onChange={(e) => handleFieldChange('venue', e.target.value)}
                        placeholder="e.g. Rambagh Palace, Jaipur"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#49341F] mb-1">
                        City &amp; State
                      </label>
                      <input
                        type="text"
                        value={fields.city || 'Jaipur, Rajasthan'}
                        onChange={(e) => handleFieldChange('city', e.target.value)}
                        placeholder="e.g. Jaipur, Rajasthan"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                      />
                    </div>
                  </div>
                  </div>

                  {/* ======================================================== */}
                  {/* WEDDING FUNCTIONS & ITINERARY (Haldi, Mehendi, Sangeet, Wedding, Reception) */}
                  {/* ======================================================== */}
                  <div className="pt-3 border-t border-[#EFE7D5] space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#8F6E3B] uppercase tracking-wider">
                        <Calendar className="w-3.5 h-3.5 text-[#A77B35]" />
                        <span>Wedding Functions &amp; Itinerary</span>
                      </div>
                      <span className="text-[10px] text-[#A77B35] font-semibold bg-[#F5EEDB] border border-[#DFCDB0] px-2 py-0.5 rounded-full">
                        {(fields.events && fields.events.length) || 5} Celebrations
                      </span>
                    </div>
                    <p className="text-[11px] text-[#7A634E] leading-normal">
                      Click or edit any ceremony (like Haldi) to open it automatically in the live preview and replace its photo!
                    </p>

                    <div className="space-y-3">
                      {(fields.events && fields.events.length > 0 ? fields.events : [
                        { name: 'Haldi', icon: 'haldi', date: 'Friday, 12 February 2027', time: '10:00 AM', venue: 'Family home, Jaipur' },
                        { name: 'Mehendi', icon: 'mehendi', date: 'Friday, 12 February 2027', time: '4:00 PM', venue: 'The courtyard, Jaipur' },
                        { name: 'Sangeet', icon: 'sangeet', date: 'Friday, 12 February 2027', time: '8:00 PM', venue: 'Rooftop lawns, Jaipur' },
                        { name: 'Wedding', icon: 'wedding', date: 'Saturday, 13 February 2027', time: '7:30 PM', venue: 'Rambagh Palace, Jaipur' },
                        { name: 'Reception', icon: 'reception', date: 'Sunday, 14 February 2027', time: '8:00 PM', venue: 'Rambagh Palace, Jaipur' },
                      ]).map((ev, idx) => {
                        const fallbackEvPhotos = [
                          '/template-01/event-haldi.jpg',
                          '/template-01/event-mehendi.jpg',
                          '/template-01/event-sangeet.jpg',
                          '/template-01/event-wedding.jpg',
                          '/template-01/event-reception.jpg',
                        ];
                        const defaultEvPhoto = fallbackEvPhotos[idx] || '/images/templates/arjun-sia-heritage-card.jpg';
                        return (
                        <div
                          key={idx}
                          onFocusCapture={() =>
                            focusPreviewSection('event', { eventIndex: idx, eventName: ev.name || '' })
                          }
                          className="p-3.5 bg-[#FAF7F0] border border-[#E4D8BA] rounded-xl space-y-2.5 transition-all hover:border-[#A77B35] focus-within:border-[#A77B35] shadow-xs"
                        >
                          <div className="flex items-center justify-between pb-1.5 border-b border-[#EFE7D5]">
                            <span className="text-xs font-serif font-bold text-[#2C2114] flex items-center gap-1.5">
                              <span className="w-4 h-4 rounded-full bg-[#8F6E3B] text-white text-[10px] flex items-center justify-center font-sans font-bold">
                                {idx + 1}
                              </span>
                              {ev.name || `Event ${idx + 1}`}
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  focusPreviewSection('event', { eventIndex: idx, eventName: ev.name || '' })
                                }
                                className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F5EEDB] hover:bg-[#EDE1C2] text-[#8F6E3B] border border-[#DFCDB0] cursor-pointer"
                              >
                                <Eye className="w-3 h-3" />
                                <span>Preview</span>
                              </button>
                              {fields.events && fields.events.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveEvent(idx)}
                                  className="text-red-500 hover:text-red-700 p-0.5 rounded"
                                  title="Remove celebration"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          {renderItemPhotoUploader({
                            previewSrc: ev.photo || fields[`evPhoto${idx + 1}`] || defaultEvPhoto,
                            label: `Change ${ev.name || `Event ${idx + 1}`} Photo`,
                            progressKey: `event_${idx}`,
                            uploadFieldKey: `evPhoto${idx + 1}`,
                            index: idx,
                            itemType: 'event',
                            onClear:
                              ev.photo || fields[`evPhoto${idx + 1}`]
                                ? () => {
                                    handleEventChange(idx, 'photo', '');
                                    handleFieldChange(`evPhoto${idx + 1}` as any, '');
                                  }
                                : undefined,
                          })}

                          <div>
                            <label className="block text-[11px] font-medium text-[#49341F] mb-1">
                              Function Name
                            </label>
                            <input
                              type="text"
                              value={ev.name}
                              onChange={(e) => handleEventChange(idx, 'name', e.target.value)}
                              placeholder="e.g. Haldi"
                              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[11px] font-semibold text-[#8F6E3B] mb-1 flex items-center gap-1">
                                <Calendar className="w-3 h-3 text-[#A77B35]" />
                                <span>Date</span>
                              </label>
                              <input
                                type="text"
                                value={ev.date || ev.when || ''}
                                onChange={(e) => handleEventChange(idx, 'date', e.target.value)}
                                placeholder="e.g. Friday, 12 February 2027"
                                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:ring-1 focus:ring-[#A77B35] font-medium"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-[#8F6E3B] mb-1 flex items-center gap-1">
                                <Clock className="w-3 h-3 text-[#A77B35]" />
                                <span>Time</span>
                              </label>
                              <input
                                type="text"
                                value={ev.time || ''}
                                onChange={(e) => handleEventChange(idx, 'time', e.target.value)}
                                placeholder="e.g. 10:00 AM"
                                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-[11px] font-medium text-[#49341F] mb-1">
                              Venue / Location &amp; Directions
                            </label>
                            <input
                              type="text"
                              value={ev.venue || ev.where || ''}
                              onChange={(e) => handleEventChange(idx, 'venue', e.target.value)}
                              placeholder="e.g. Family home, Jaipur"
                              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DFCEAF] bg-white focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                            />
                          </div>
                        </div>
                        );
                      })}

                      <button
                        type="button"
                        onClick={handleAddEvent}
                        className="w-full py-2 px-3 border border-dashed border-[#A77B35] rounded-xl text-xs font-medium text-[#8F6E3B] hover:bg-[#FAF7F0] flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Celebration Function</span>
                      </button>
                    </div>
                  </div>

                  {/* ======================================================== */}
                  {/* FAMILY HOSTS & ELDERS */}
                  {/* ======================================================== */}
                  <div onFocusCapture={() => focusPreviewSection('family')} className="space-y-4">
                  <div className="pt-3 border-t border-[#EFE7D5] space-y-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#8F6E3B] uppercase tracking-wider">
                      <Heart className="w-3.5 h-3.5 text-[#A77B35]" />
                      <span>Family Hosts &amp; Elders</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium text-[#49341F] mb-1">
                          Groom&apos;s Parents
                        </label>
                        <input
                          type="text"
                          value={fields.groomParents || 'Smt. Madhuri & Shri Prakash Joshi'}
                          onChange={(e) => handleFieldChange('groomParents', e.target.value)}
                          placeholder="Smt. Madhuri & Shri Prakash Joshi"
                          className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#49341F] mb-1">
                          Bride&apos;s Parents
                        </label>
                        <input
                          type="text"
                          value={fields.brideParents || 'Smt. Hema & Shri Kiran Vyas'}
                          onChange={(e) => handleFieldChange('brideParents', e.target.value)}
                          placeholder="Smt. Hema & Shri Kiran Vyas"
                          className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#49341F] mb-1">
                        Hosted By / Family Lineage
                      </label>
                      <input
                        type="text"
                        value={fields.host || 'The Joshi and Vyas families'}
                        onChange={(e) => handleFieldChange('host', e.target.value)}
                        placeholder="e.g. The Joshi and Vyas families"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#49341F] mb-1">
                      RSVP / WhatsApp Line
                    </label>
                    <input
                      type="text"
                      value={fields.rsvp || 'RSVP on WhatsApp (+91 919876543210)'}
                      onChange={(e) => handleFieldChange('rsvp', e.target.value)}
                      placeholder="RSVP details..."
                      className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#49341F] mb-1">
                      Personal Message
                    </label>
                    <textarea
                      rows={3}
                      value={fields.message || ''}
                      onChange={(e) => handleFieldChange('message', e.target.value)}
                      placeholder="Personal message..."
                      className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                    />
                  </div>
                  </div>
                </>
              ) : (
                <>
                  {/* Template 1 & Template 4: Names, Date, Venue, Parents, Functions */}
                  <div onFocusCapture={() => focusPreviewSection('hero')}>
                    <label className="block text-xs font-semibold text-[#8F6E3B] mb-1">
                      Couple&apos;s Names
                    </label>
                    <input
                      type="text"
                      value={fields.names || 'Aarav & Riya'}
                      onChange={(e) => handleFieldChange('names', e.target.value)}
                      placeholder="e.g. Aarav & Riya"
                      className="w-full px-3.5 py-2.5 text-sm font-serif font-medium rounded-lg border border-[#A77B35]/50 bg-white focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                    />
                  </div>

                  <div onFocusCapture={() => focusPreviewSection('details')} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#49341F] mb-1">
                        Wedding Date
                      </label>
                      <input
                        type="text"
                        value={fields.date || 'Friday, 18 December 2026'}
                        onChange={(e) => handleFieldChange('date', e.target.value)}
                        placeholder="e.g. Friday, 18 December 2026"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#49341F] mb-1">
                        Muhurat / Time
                      </label>
                      <input
                        type="text"
                        value={fields.time || '5:00 PM Onwards'}
                        onChange={(e) => handleFieldChange('time', e.target.value)}
                        placeholder="e.g. 5:00 PM Onwards"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#49341F] mb-1">
                        Royal Venue
                      </label>
                      <input
                        type="text"
                        value={fields.venue || 'The Heritage Palace & Gardens'}
                        onChange={(e) => handleFieldChange('venue', e.target.value)}
                        placeholder="e.g. The Heritage Palace"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#49341F] mb-1">
                        City &amp; State
                      </label>
                      <input
                        type="text"
                        value={fields.city || 'Jaipur, Rajasthan'}
                        onChange={(e) => handleFieldChange('city', e.target.value)}
                        placeholder="e.g. Jaipur, Rajasthan"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                      />
                    </div>
                  </div>
                  </div>

                  <div onFocusCapture={() => focusPreviewSection('family')} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#49341F] mb-1">
                        Bride&apos;s Parents
                      </label>
                      <input
                        type="text"
                        value={fields.brideParents || ''}
                        onChange={(e) => handleFieldChange('brideParents', e.target.value)}
                        placeholder="Mrs. Gayatri & Dr. Harshvardhan Kapoor"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#49341F] mb-1">
                        Groom&apos;s Parents
                      </label>
                      <input
                        type="text"
                        value={fields.groomParents || ''}
                        onChange={(e) => handleFieldChange('groomParents', e.target.value)}
                        placeholder="Mrs. Sunita & Mr. Vikramaditya Singhania"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                      />
                    </div>
                  </div>

                  {/* Template 1: Wedding Celebration Events */}
                  <div className="pt-3 border-t border-[#EFE7D5] space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#8F6E3B] uppercase tracking-wider">
                        <Calendar className="w-3.5 h-3.5 text-[#A77B35]" />
                        <span>Wedding Functions &amp; Itinerary</span>
                      </div>
                      <span className="text-[10px] text-[#A77B35] font-semibold bg-[#F5EEDB] border border-[#DFCDB0] px-2 py-0.5 rounded-full">
                        {(fields.events && fields.events.length) || 4} Functions
                      </span>
                    </div>

                    <div className="space-y-3">
                      {(fields.events && fields.events.length > 0 ? fields.events : [
                        { name: 'Haldi Ceremony', icon: 'haldi', date: 'Thursday, 17 December 2026', time: '10:00 AM', venue: 'The Courtyard, Jaipur' },
                        { name: 'Mehendi & Sangeet', icon: 'mehendi', date: 'Thursday, 17 December 2026', time: '6:30 PM', venue: 'The Royal Lawns, Jaipur' },
                        { name: 'Wedding Ceremony', icon: 'wedding', date: 'Friday, 18 December 2026', time: '5:00 PM', venue: 'The Heritage Palace, Jaipur' },
                        { name: 'Grand Reception', icon: 'reception', date: 'Saturday, 19 December 2026', time: '8:00 PM', venue: 'Palace Ballroom, Jaipur' },
                      ]).map((ev, idx) => {
                        const evKeyLower = `${ev.icon || ''} ${ev.name || ''}`.toLowerCase();
                        const defaultEvImg = evKeyLower.includes('haldi')
                          ? '/template-01/event-haldi.jpg'
                          : evKeyLower.includes('mehendi')
                            ? '/template-01/event-mehendi.jpg'
                            : evKeyLower.includes('sangeet')
                              ? '/template-01/event-sangeet.jpg'
                              : evKeyLower.includes('reception')
                                ? '/template-01/event-reception.jpg'
                                : '/template-01/event-wedding.jpg';
                        return (
                        <div
                          key={idx}
                          onFocusCapture={() =>
                            focusPreviewSection('event', { eventIndex: idx, eventName: ev.name || '' })
                          }
                          className="p-3 bg-[#FAF7F0] border border-[#E4D8BA] rounded-xl space-y-2 transition-colors focus-within:border-[#A77B35]"
                        >
                          <div className="flex items-center justify-between pb-1 border-b border-[#EFE7D5]">
                            <span className="text-xs font-serif font-bold text-[#2C2114]">
                              {idx + 1}. {ev.name}
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  focusPreviewSection('event', { eventIndex: idx, eventName: ev.name || '' })
                                }
                                className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F5EEDB] hover:bg-[#EDE1C2] text-[#8F6E3B] border border-[#DFCDB0] cursor-pointer"
                              >
                                <Eye className="w-3 h-3" />
                                <span>Open on Left</span>
                              </button>
                              {fields.events && fields.events.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveEvent(idx)}
                                  className="text-red-500 hover:text-red-700 p-0.5 rounded"
                                  title="Remove function"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                          {renderItemPhotoUploader({
                            previewSrc: ev.photo || fields[`evPhoto${idx + 1}`] || defaultEvImg,
                            label: `Change ${ev.name || `Function ${idx + 1}`} Photo`,
                            progressKey: `event_${idx}`,
                            uploadFieldKey: `evPhoto${idx + 1}`,
                            index: idx,
                            itemType: 'event',
                            onClear:
                              ev.photo || fields[`evPhoto${idx + 1}`]
                                ? () => {
                                    handleEventChange(idx, 'photo', '');
                                    handleFieldChange(`evPhoto${idx + 1}` as any, '');
                                  }
                                : undefined,
                          })}
                          <div>
                            <label className="block text-[11px] font-medium text-[#49341F] mb-0.5">Function Name</label>
                            <input
                              type="text"
                              value={ev.name}
                              onChange={(e) => handleEventChange(idx, 'name', e.target.value)}
                              className="w-full px-2 py-1 text-xs rounded border border-[#DFCEAF] bg-white focus:outline-none"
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
                                onChange={(e) => handleEventChange(idx, 'date', e.target.value)}
                                className="w-full px-2 py-1 text-xs rounded border border-[#DFCEAF] bg-white focus:outline-none font-medium"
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
                                onChange={(e) => handleEventChange(idx, 'time', e.target.value)}
                                className="w-full px-2 py-1 text-xs rounded border border-[#DFCEAF] bg-white focus:outline-none"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-[#49341F] mb-0.5">Venue Location</label>
                            <input
                              type="text"
                              value={ev.venue || ev.where || ''}
                              onChange={(e) => handleEventChange(idx, 'venue', e.target.value)}
                              className="w-full px-2 py-1 text-xs rounded border border-[#DFCEAF] bg-white focus:outline-none"
                            />
                          </div>
                        </div>
                        );
                      })}

                      <button
                        type="button"
                        onClick={handleAddEvent}
                        className="w-full py-2 px-3 border border-dashed border-[#A77B35] rounded-xl text-xs font-medium text-[#8F6E3B] hover:bg-[#FAF7F0] flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Celebration Function</span>
                      </button>
                    </div>
                  </div>

                  <div onFocusCapture={() => focusPreviewSection('family')}>
                    <label className="block text-xs font-medium text-[#49341F] mb-1">
                      Personal Invitation Message
                    </label>
                    <textarea
                      rows={3}
                      value={fields.message || ''}
                      onChange={(e) => handleFieldChange('message', e.target.value)}
                      placeholder="Invitation message..."
                      className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFCEAF] bg-[#FCFAF6] focus:outline-none focus:ring-1 focus:ring-[#A77B35]"
                    />
                  </div>
                </>
              )}

              {/* ======================================================== */}
              {/* PHOTO & VISUAL FRAMING STUDIO (Fix cutting & reposition) */}
              {/* ======================================================== */}
              <div
                id="photo-framing-studio"
                onFocusCapture={() => focusPreviewSection('photo')}
                className="pt-5 border-t border-[#EFE7D5] space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#8F6E3B] uppercase tracking-wider">
                    <Camera className="w-3.5 h-3.5 text-[#A77B35]" />
                    <span>Photo &amp; Framing Studio</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => focusPreviewSection('photo')}
                    className="inline-flex items-center gap-1 text-[10px] text-[#A77B35] hover:bg-[#EDE1C2] font-semibold bg-[#F5EEDB] border border-[#DFCDB0] px-2 py-0.5 rounded-full cursor-pointer transition-colors"
                  >
                    <Eye className="w-3 h-3" />
                    <span>Preview Photo on Left</span>
                  </button>
                </div>
                <p className="text-[11px] text-[#7A634E] leading-normal">
                  Upload your photo and adjust framing sliders so faces, outfits, or celebration elements are never cut off.
                </p>

                {/* Status / Alert Messages */}
                {photoUploadSuccess && (
                  <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-medium flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>{photoUploadSuccess}</span>
                  </div>
                )}
                {photoUploadError && (
                  <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-[11px] font-medium flex items-center gap-2">
                    <AlertCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                    <span>{photoUploadError}</span>
                  </div>
                )}

                {/* Photo Upload & Preview Grid */}
                <div className="p-3.5 bg-[#FAF7F0] border border-[#E4D8BA] rounded-xl space-y-3">
                  <div className="flex items-start gap-3.5">
                    {/* Live Mini Preview with exact Framing applied */}
                    <div className="relative w-24 h-28 rounded-xl overflow-hidden border-2 border-[#A77B35] bg-black/10 shrink-0 shadow-inner">
                      <img
                        src={getEffectivePhoto()}
                        alt="Framed Photo Preview"
                        className="w-full h-full transition-all duration-150"
                        style={{
                          objectFit: fields.photoFit || 'cover',
                          objectPosition: `${fields.photoPositionX ?? 50}% ${fields.photoPositionY ?? 50}%`,
                          transform: `scale(${fields.photoScale ?? 1})`,
                        }}
                      />
                      <div className="absolute inset-0 border border-white/30 rounded-xl pointer-events-none" />
                      <span className="absolute bottom-1 right-1 bg-black/60 text-white text-[9px] px-1 py-0.5 rounded font-mono">
                        Preview
                      </span>
                    </div>

                    {/* Upload Controls */}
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
                          className="px-2.5 py-1 text-[11px] font-semibold bg-[#FAF5EA] hover:bg-[#F2ECE0] text-[#5C4523] border border-[#DFCDB0] rounded transition-colors"
                        >
                          Apply
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Framing Adjustments */}
                  <div className="pt-3 border-t border-[#EFE7D5] space-y-3">
                    {/* Fit Mode */}
                    <div>
                      <label className="block text-[11px] font-semibold text-[#8F6E3B] mb-1">
                        Frame Fit Style
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => handleFieldChange('photoFit', 'cover')}
                          className={`py-1.5 px-2 text-xs rounded-lg border font-medium transition-all ${(fields.photoFit || 'cover') === 'cover'
                            ? 'bg-[#8F6E3B] text-white border-[#8F6E3B]'
                            : 'bg-white text-[#49341F] border-[#DFCEAF] hover:bg-[#FAF7F0]'
                            }`}
                        >
                          Fill Frame (Cover)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleFieldChange('photoFit', 'contain')}
                          className={`py-1.5 px-2 text-xs rounded-lg border font-medium transition-all ${fields.photoFit === 'contain'
                            ? 'bg-[#8F6E3B] text-white border-[#8F6E3B]'
                            : 'bg-white text-[#49341F] border-[#DFCEAF] hover:bg-[#FAF7F0]'
                            }`}
                        >
                          Show Full (No Cut)
                        </button>
                      </div>
                    </div>

                    {/* Vertical Position (Move Up / Down) */}
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-semibold text-[#49341F] mb-1">
                        <span className="flex items-center gap-1">
                          <MoveVertical className="w-3 h-3 text-[#A77B35]" />
                          <span>Vertical Position (Fix Top/Bottom Cutting)</span>
                        </span>
                        <span className="font-mono text-[#8F6E3B]">{fields.photoPositionY ?? 50}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={fields.photoPositionY ?? 50}
                        onChange={(e) => handleFieldChange('photoPositionY', Number(e.target.value))}
                        className="w-full accent-[#A77B35] cursor-pointer"
                      />
                      <div className="flex items-center justify-between text-[10px] text-[#8F6E3B] mt-1">
                        <button
                          type="button"
                          onClick={() => handleFieldChange('photoPositionY', 10)}
                          className="hover:underline"
                        >
                          Top (10%)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleFieldChange('photoPositionY', 50)}
                          className="hover:underline font-semibold"
                        >
                          Center (50%)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleFieldChange('photoPositionY', 85)}
                          className="hover:underline font-semibold text-[#B62A42]"
                          title="Pulls photo up so cupcakes, hands, or outfits at bottom aren't cut"
                        >
                          Show Bottom (85%)
                        </button>
                      </div>
                    </div>

                    {/* Horizontal Position (Move Left / Right) */}
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-semibold text-[#49341F] mb-1">
                        <span className="flex items-center gap-1">
                          <MoveHorizontal className="w-3 h-3 text-[#A77B35]" />
                          <span>Horizontal Position (Left / Right)</span>
                        </span>
                        <span className="font-mono text-[#8F6E3B]">{fields.photoPositionX ?? 50}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={fields.photoPositionX ?? 50}
                        onChange={(e) => handleFieldChange('photoPositionX', Number(e.target.value))}
                        className="w-full accent-[#A77B35] cursor-pointer"
                      />
                      <div className="flex items-center justify-between text-[10px] text-[#8F6E3B] mt-1">
                        <button
                          type="button"
                          onClick={() => handleFieldChange('photoPositionX', 15)}
                          className="hover:underline"
                        >
                          Left (15%)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleFieldChange('photoPositionX', 50)}
                          className="hover:underline font-semibold"
                        >
                          Center (50%)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleFieldChange('photoPositionX', 85)}
                          className="hover:underline"
                        >
                          Right (85%)
                        </button>
                      </div>
                    </div>

                    {/* Zoom / Scale */}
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
                        onChange={(e) => handleFieldChange('photoScale', Number(e.target.value))}
                        className="w-full accent-[#A77B35] cursor-pointer"
                      />
                      <div className="flex items-center justify-between text-[10px] text-[#8F6E3B] mt-1">
                        <button
                          type="button"
                          onClick={() => handleFieldChange('photoScale', 0.85)}
                          className="hover:underline"
                        >
                          Fit In (85%)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleFieldChange('photoScale', 1)}
                          className="hover:underline font-semibold"
                        >
                          Original (100%)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleFieldChange('photoScale', 1.2)}
                          className="hover:underline"
                        >
                          Zoom In (120%)
                        </button>
                      </div>
                    </div>

                    {/* Reset Framing Button */}
                    <div className="flex justify-end pt-1">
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
                </div>
              </div>

              {/* ======================================================== */}
              {/* SAVE & APPLY CHANGES BUTTON (At the end of Details)     */}
              {/* ======================================================== */}
              <div className="pt-4 border-t border-[#DFCDB0] sticky bottom-0 bg-[#FFFDF9]/95 backdrop-blur-md p-4 -mx-4 sm:-mx-6 -mb-4 sm:-mb-6 shadow-[0_-8px_25px_rgba(73,52,31,0.08)] z-20 space-y-2">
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
                  <span>✦ Saves all custom dates, names, venues &amp; photos</span>
                  <button
                    type="button"
                    onClick={() => setMobileView('preview')}
                    className="md:hidden font-semibold underline text-[#8F6E3B] hover:text-[#5C4523] cursor-pointer"
                  >
                    View in Live Preview 📱
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: MUSIC FREEDOM ("USE WHATEVER SONG WE WANT") */}
          {activeTab === 'music' && (
            <div className="p-4 sm:p-6 space-y-6 pb-36">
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
                          className={`py-1.5 px-1 rounded-lg text-xs font-bold text-center transition-all cursor-pointer border ${
                            isSelected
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

                {/* SAVE & APPLY CHANGES BUTTON (At the end of Music) */}
                <div className="pt-4 border-t border-[#DFCDB0] sticky bottom-0 bg-[#FFFDF9]/95 backdrop-blur-md p-4 -mx-4 sm:-mx-6 -mb-4 sm:-mb-6 shadow-[0_-8px_25px_rgba(73,52,31,0.08)] z-20 space-y-2">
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
                    <span>✦ Saves audio loop and start timestamp to preview</span>
                    <button
                      type="button"
                      onClick={() => setMobileView('preview')}
                      className="md:hidden font-semibold underline text-[#8F6E3B] hover:text-[#5C4523] cursor-pointer"
                    >
                      View in Live Preview 📱
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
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
