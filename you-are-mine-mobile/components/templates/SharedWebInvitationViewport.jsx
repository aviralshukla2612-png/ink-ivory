import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Platform,
  Linking,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { Colors } from '../../constants/colors';
import { Config } from '../../constants/config';
import { resolveStageBackdropKey, resolveWebsiteTemplateRoute } from '../../constants/stageBackdrop';
import { MobileIntroOverlay } from '../preview/MobileIntroOverlay';

function injectSharedOfflineFonts(html) {
  if (!html || typeof html !== 'string') return '';
  try {
    const { SHARED_OFFLINE_FONTS_CSS } = require('./sharedOfflineFontsCss');
    if (!SHARED_OFFLINE_FONTS_CSS) return html;
    if (html.includes('</head>')) {
      return html.replace('</head>', `<style>${SHARED_OFFLINE_FONTS_CSS}</style></head>`);
    }
    return `<style>${SHARED_OFFLINE_FONTS_CSS}</style>${html}`;
  } catch {
    return html;
  }
}

function getTemplateMeta(rawId) {
  if (rawId.includes('template-10') || rawId.includes('storybook-10') || rawId.includes('lotus-temple-animated')) {
    return {
      key: '10',
      defaultTitle: 'Royal Lotus Animated Story',
      defaultNames: 'Rahul & Soniya',
      defaultPaletteBg: '#120b08',
    };
  }
  if (rawId.includes('template-09') || rawId.includes('editorial-09') || rawId.includes('black-gold-editorial')) {
    return {
      key: '09',
      defaultTitle: 'Black & Gold Editorial Video',
      defaultNames: 'Rachelle and Michael',
      defaultPaletteBg: '#181615',
    };
  }
  if (rawId.includes('template-08') || rawId.includes('jaipur-08') || rawId.includes('royal-jaipur')) {
    return {
      key: '08',
      defaultTitle: 'Royal Jaipur Palace Story',
      defaultNames: 'Shreya & Jay',
      defaultPaletteBg: '#0e0809',
    };
  }
  if (rawId.includes('template-07') || rawId.includes('mughal-07') || rawId.includes('mughal-archway')) {
    return {
      key: '07',
      defaultTitle: 'Royal Mughal Archway',
      defaultNames: 'Shanaya Arshad & Faran Suhail',
      defaultPaletteBg: '#ede1d3',
    };
  }
  if (rawId.includes('06') || rawId.includes('terrace') || rawId.includes('lakeside')) {
    return {
      key: '06',
      defaultTitle: 'Lakeside Terrace Palace',
      defaultNames: 'Raghav & Ananya',
      defaultPaletteBg: '#f6e7df',
    };
  }
  if (rawId.includes('navy') || rawId === 'tpl-wedding-navy-01') {
    return {
      key: '01',
      defaultTitle: 'Royal Navy Palace',
      defaultNames: 'Aarav & Riya',
      defaultPaletteBg: '#0F1E36',
    };
  }
  if (rawId.includes('gold-02') || rawId.includes('lake') || rawId.includes('anniversary')) {
    return {
      key: '02',
      defaultTitle: 'Lake Palace Heritage',
      defaultNames: 'Arjun & Sia',
      defaultPaletteBg: '#22332a',
    };
  }
  if (rawId.includes('temple-03') || rawId.includes('thirumanam') || rawId.includes('garden-03')) {
    return {
      key: '03',
      defaultTitle: 'Traditional Thirumanam',
      defaultNames: 'Meera & Ashwin',
      defaultPaletteBg: '#1a3329',
    };
  }
  if (rawId.includes('south-indian-05') || rawId.includes('indian-05') || rawId.includes('tanjore')) {
    return {
      key: '05',
      defaultTitle: 'Royal Tanjore Heritage',
      defaultNames: 'Diya & Siddharth',
      defaultPaletteBg: '#2a151b',
    };
  }
  if (rawId.includes('valentine') || rawId === 'valentine') {
    return {
      key: 'valentine',
      defaultTitle: 'Sealed Love Letter',
      defaultNames: 'Aarav & Riya',
      defaultPaletteBg: '#FFF4F0',
    };
  }
  if (rawId.includes('birthday') || rawId === 'birthday') {
    return {
      key: 'birthday',
      defaultTitle: 'Golden Birthday Surprise',
      defaultNames: 'Ananya',
      defaultPaletteBg: '#FFF3EE',
    };
  }
  if (rawId.includes('date-planner') || rawId === 'date-planner') {
    return {
      key: 'date-planner',
      defaultTitle: 'Our Perfect Date',
      defaultNames: 'Riya & Aarav',
      defaultPaletteBg: '#FFF4F0',
    };
  }
  return {
    key: '04',
    defaultTitle: 'The Grand Udaipur Palace',
    defaultNames: 'Tara & Kabir',
    defaultPaletteBg: '#fffaf1',
  };
}

function loadOfflineBundledHtml(metaKey) {
  let rawHtml = '';
  switch (metaKey) {
    case '01':
      rawHtml = require('./bundledTemplate01Html').TEMPLATE_01_BUNDLED_HTML;
      break;
    case '02':
      rawHtml = require('./bundledTemplate02Html').TEMPLATE_02_BUNDLED_HTML;
      break;
    case '03':
      rawHtml = require('./bundledTemplate03Html').TEMPLATE_03_BUNDLED_HTML;
      break;
    case '05':
      rawHtml = require('./bundledTemplate05Html').TEMPLATE_05_BUNDLED_HTML;
      break;
    case '06':
      rawHtml = require('./bundledTemplate06Html').TEMPLATE_06_BUNDLED_HTML;
      break;
    case '07':
      rawHtml = require('./bundledTemplate07Html').TEMPLATE_07_BUNDLED_HTML;
      break;
    case '08':
      rawHtml = require('./bundledTemplate08Html').TEMPLATE_08_BUNDLED_HTML;
      break;
    case '09':
      rawHtml = require('./bundledTemplate09Html').TEMPLATE_09_BUNDLED_HTML;
      break;
    case 'valentine':
      rawHtml = require('./bundledValentineHtml').TEMPLATE_VALENTINE_BUNDLED_HTML;
      break;
    case 'birthday':
      rawHtml = require('./bundledBirthdayHtml').TEMPLATE_BIRTHDAY_BUNDLED_HTML;
      break;
    case 'date-planner':
      rawHtml = require('./bundledDatePlannerHtml').TEMPLATE_DATE_PLANNER_BUNDLED_HTML;
      break;
    default:
      rawHtml = require('./bundledTemplate04Html').TEMPLATE_04_BUNDLED_HTML;
      break;
  }
  return injectSharedOfflineFonts(rawHtml);
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

/**
 * SharedWebInvitationViewport
 * 
 * Unified host component for embedding canonical HTML5/CSS3 celebration templates
 * inside the native Expo mobile app with offline reliability and real-time
 * bidirectional postMessage synchronization.
 * 
 * Supported Royal Templates:
 * - Template 02: Lake Palace Heritage (Arjun & Sia)
 * - Template 03: Traditional Thirumanam (Meera & Ashwin)
 * - Template 04: Udaipur Paper Palace (Tara & Kabir)
 * - Template 05: Royal Tanjore Heritage (Diya & Siddharth)
 */
export function SharedWebInvitationViewport({
  template,
  draftData,
  isEditable = false,
  onCustomize,
  onClose,
  onPlaybackRequest,
  onRenderReady,
}) {
  const webViewRef = useRef(null);
  const iframeRef = useRef(null);
  const [isReady, setIsReady] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [useFallbackHtml, setUseFallbackHtml] = useState(false);
  const [offlineIntroDone, setOfflineIntroDone] = useState(Boolean(isEditable));

  const rawId = String(template?.id || draftData?.templateId || draftData?.id || '').toLowerCase();
  const templateKey = useMemo(() => resolveStageBackdropKey(rawId), [rawId]);
  const websiteRoute = useMemo(() => resolveWebsiteTemplateRoute(rawId), [rawId]);

  // Resolve server-driven metadata cleanly before falling back to local template constants
  const { key: offlineKey, defaultTitle: fallbackTitle, defaultNames, defaultPaletteBg: fallbackBg } = useMemo(
    () => getTemplateMeta(rawId),
    [rawId]
  );
  const defaultTitle = template?.title || fallbackTitle;
  const defaultPaletteBg = template?.designConfig?.themeColor || fallbackBg;

  // Prepare custom invitation data payload
  const customPayload = useMemo(() => {
    const fields = draftData?.fields || template?.defaultFields || {};
    const names = fields.names || defaultNames;
    const parts = String(names)
      .split(/(?:\s*(?:&|\+|♡|❤)\s*|\s+(?:and|weds|with|संग|और|आणि|संगे|અને|સંગ|ও|এবং|மற்றும்)\s+)/i)
      .map((s) => s.trim())
      .filter(Boolean);
    const groomName = fields.firstName !== undefined ? String(fields.firstName) : (parts[0] || 'Groom');
    const brideName = fields.secondName !== undefined ? String(fields.secondName) : (parts[1] || '');

    return {
      names,
      firstName: fields.firstName,
      secondName: fields.secondName,
      nameJoiner: fields.nameJoiner,
      groom: fields.groom || groomName,
      bride: fields.bride || brideName,
      date: fields.date || fields.weddingDate || 'Friday, 18 December 2026',
      time: fields.time || '',
      weddingDate: fields.weddingDate || fields.date || 'Friday, 18 December 2026',
      venue: fields.venue || fields.venueName || 'The City Palace Complex, Udaipur',
      venueName: fields.venueName || fields.venue || 'The City Palace Complex, Udaipur',
      city: fields.city || 'Udaipur, Rajasthan',
      mapUrl: fields.mapUrl || '',
      rsvp: fields.rsvp || '',
      brideParents: fields.brideParents !== undefined ? fields.brideParents : (offlineKey === '07' ? 'DAUGHTER OF MR. & MRS.\nMALIK ARSHAD NASEEM' : 'Smt. Sunita & Shri Harshvardhan Singhania'),
      groomParents: fields.groomParents !== undefined ? fields.groomParents : (offlineKey === '07' ? 'SON OF MR. & MRS.\nMALIK SUHAIL YAWAR' : 'Smt. Gayatri & Shri Vikramaditya Kapoor'),
      family: fields.family || fields.host || 'Singhania & Kapoor Families',
      host: fields.host || fields.family || 'Singhania & Kapoor Families',
      eyebrow: fields.eyebrow,
      requestLine: fields.requestLine,
      headline: fields.headline,
      introLine: fields.introLine,
      venueLabel: fields.venueLabel,
      eventsHeading: fields.eventsHeading,
      message: fields.message,
      eldersBlessing: fields.eldersBlessing,
      lovingMemory: fields.lovingMemory,
      littleOnes: fields.littleOnes,
      closingHeading: fields.closingHeading,
      closingNote: fields.closingNote,
      detailsHeading: fields.detailsHeading,
      detail1Title: fields.detail1Title,
      detail1Body: fields.detail1Body,
      detail2Title: fields.detail2Title,
      detail2Body: fields.detail2Body,
      detail3Title: fields.detail3Title,
      detail3Body: fields.detail3Body,
      rsvpPrefix: fields.rsvpPrefix,
      rsvpDeadline: fields.rsvpDeadline,
      heroVideoUrl: fields.heroVideoUrl,
      programVideoUrl: fields.programVideoUrl,
      closingVideoUrl: fields.closingVideoUrl,
      groomPhotoUrl: fields.groomPhotoUrl,
      bridePhotoUrl: fields.bridePhotoUrl,
      groomPhotoPositionX: fields.groomPhotoPositionX,
      groomPhotoPositionY: fields.groomPhotoPositionY,
      groomPhotoScale: fields.groomPhotoScale,
      bridePhotoPositionX: fields.bridePhotoPositionX,
      bridePhotoPositionY: fields.bridePhotoPositionY,
      bridePhotoScale: fields.bridePhotoScale,
      events: fields.events,
      cardLanguage: fields.cardLanguage,
      audioSource: fields.audioSource || (offlineKey === '09' ? '/audio/leja-instrumental.mp3' : offlineKey === '08' ? '/audio/alfaaz.mp3' : offlineKey === '07' ? '/audio/taaj-instrumental.mp3' : offlineKey === '06' ? '/audio/tum-prem-ho.mp3' : '/music/mangal-rang.mp3'),
      audioStartTime: fields.audioStartTime || 0,
      audioClipDuration: fields.audioClipDuration || 0,
      audioEndTime: fields.audioEndTime || 0,
    };
  }, [draftData, template, defaultNames]);

  // Build live website URL dynamically from API template metadata (works for all future VPS templates with zero APK updates)
  const liveTemplateUrl = useMemo(() => {
    const base = String(Config.API_BASE_URL || '').trim().replace(/\/+$/, '');
    if (!base) return null;

    const params = new URLSearchParams();
    if (isEditable) {
      params.set('studio', '1');
    } else {
      params.set('published', 'true');
    }

    const customRoute = template?.liveDemoUrl || websiteRoute;
    if (customRoute && typeof customRoute === 'string' && customRoute.startsWith('/')) {
      params.set('route', customRoute);
    }

    const fields = draftData?.fields;
    if (fields) {
      if (fields.names) params.set('names', String(fields.names));
      if (fields.firstName !== undefined) params.set('firstName', String(fields.firstName));
      if (fields.secondName !== undefined) params.set('secondName', String(fields.secondName));
      if (fields.nameJoiner !== undefined) params.set('nameJoiner', String(fields.nameJoiner));
      if (fields.groom) params.set('groom', String(fields.groom));
      if (fields.bride) params.set('bride', String(fields.bride));
      if (fields.date || fields.weddingDate) params.set('date', String(fields.date || fields.weddingDate));
      if (fields.time) params.set('time', String(fields.time));
      if (fields.venue || fields.venueName) params.set('venue', String(fields.venue || fields.venueName));
      if (fields.city) params.set('city', String(fields.city));
      if (fields.brideParents !== undefined) params.set('brideParents', String(fields.brideParents));
      if (fields.groomParents !== undefined) params.set('groomParents', String(fields.groomParents));
      if (fields.host || fields.family) params.set('family', String(fields.host || fields.family));
      if (fields.message) params.set('message', String(fields.message));
      if (fields.eyebrow !== undefined) params.set('eyebrow', String(fields.eyebrow));
      if (fields.requestLine !== undefined) params.set('requestLine', String(fields.requestLine));
      if (fields.headline !== undefined) params.set('headline', String(fields.headline));
      if (fields.introLine !== undefined) params.set('introLine', String(fields.introLine));
      if (fields.venueLabel !== undefined) params.set('venueLabel', String(fields.venueLabel));
      if (fields.eventsHeading !== undefined) params.set('eventsHeading', String(fields.eventsHeading));
      if (Array.isArray(fields.events) && fields.events.length > 0) {
        try {
          params.set(
            'eventsJson',
            JSON.stringify(
              fields.events.map((ev) => ({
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
      if (fields.eldersBlessing) params.set('eldersBlessing', String(fields.eldersBlessing));
      if (fields.lovingMemory) params.set('lovingMemory', String(fields.lovingMemory));
      if (fields.littleOnes) params.set('littleOnes', String(fields.littleOnes));
      if (fields.closingHeading) params.set('closingHeading', String(fields.closingHeading));
      if (fields.closingNote) params.set('closingNote', String(fields.closingNote));
      if (fields.detailsHeading !== undefined) params.set('detailsHeading', String(fields.detailsHeading));
      if (fields.detail1Title !== undefined) params.set('detail1Title', String(fields.detail1Title));
      if (fields.detail1Body !== undefined) params.set('detail1Body', String(fields.detail1Body));
      if (fields.detail2Title !== undefined) params.set('detail2Title', String(fields.detail2Title));
      if (fields.detail2Body !== undefined) params.set('detail2Body', String(fields.detail2Body));
      if (fields.detail3Title !== undefined) params.set('detail3Title', String(fields.detail3Title));
      if (fields.detail3Body !== undefined) params.set('detail3Body', String(fields.detail3Body));
      if (fields.rsvpPrefix !== undefined) params.set('rsvpPrefix', String(fields.rsvpPrefix));
      if (fields.rsvpDeadline !== undefined) params.set('rsvpDeadline', String(fields.rsvpDeadline));
      if (fields.heroVideoUrl && !String(fields.heroVideoUrl).startsWith('data:')) params.set('heroVideoUrl', String(fields.heroVideoUrl));
      if (fields.programVideoUrl && !String(fields.programVideoUrl).startsWith('data:')) params.set('programVideoUrl', String(fields.programVideoUrl));
      if (fields.closingVideoUrl && !String(fields.closingVideoUrl).startsWith('data:')) params.set('closingVideoUrl', String(fields.closingVideoUrl));
      if (fields.rsvp) params.set('rsvp', String(fields.rsvp));
      if (fields.mapUrl) params.set('mapUrl', String(fields.mapUrl));
      if (fields.groomPhotoUrl && !String(fields.groomPhotoUrl).startsWith('data:')) params.set('groomPhotoUrl', String(fields.groomPhotoUrl));
      if (fields.bridePhotoUrl && !String(fields.bridePhotoUrl).startsWith('data:')) params.set('bridePhotoUrl', String(fields.bridePhotoUrl));
      if (fields.groomPhotoPositionX !== undefined) params.set('groomPhotoPositionX', String(fields.groomPhotoPositionX));
      if (fields.groomPhotoPositionY !== undefined) params.set('groomPhotoPositionY', String(fields.groomPhotoPositionY));
      if (fields.groomPhotoScale !== undefined) params.set('groomPhotoScale', String(fields.groomPhotoScale));
      if (fields.bridePhotoPositionX !== undefined) params.set('bridePhotoPositionX', String(fields.bridePhotoPositionX));
      if (fields.bridePhotoPositionY !== undefined) params.set('bridePhotoPositionY', String(fields.bridePhotoPositionY));
      if (fields.bridePhotoScale !== undefined) params.set('bridePhotoScale', String(fields.bridePhotoScale));
      if (fields.audioSource) params.set('audioSource', String(fields.audioSource));
      if (fields.audioStartTime) params.set('audioStartTime', String(fields.audioStartTime));
    }

    const rawEmbedPath =
      typeof template?.embedUrl === 'string' && template.embedUrl.startsWith('/')
        ? template.embedUrl
        : `/embed/${encodeURIComponent(template?.slug || template?.id || draftData?.templateId || templateKey)}`;
    const qs = params.toString();
    const joinChar = rawEmbedPath.includes('?') ? '&' : '?';
    return `${base}${rawEmbedPath}${qs ? `${joinChar}${qs}` : ''}`;
  }, [template, websiteRoute, templateKey, isEditable, draftData]);

  useEffect(() => {
    setUseFallbackHtml(!liveTemplateUrl);
  }, [liveTemplateUrl]);

  useEffect(() => {
    setOfflineIntroDone(Boolean(isEditable));
  }, [rawId, isEditable]);

  // Load heavy offline fallback HTML lazily only when online route is unavailable
  const bundledHtml = useMemo(() => {
    if (liveTemplateUrl && !useFallbackHtml) return '';
    return loadOfflineBundledHtml(offlineKey);
  }, [offlineKey, liveTemplateUrl, useFallbackHtml]);

  // Synchronize draft fields into WebView / Web iframe via window.postMessage
  const syncDraftToWeb = useCallback(() => {
    if (Platform.OS === 'web') {
      try {
        let targetOrigin = typeof window !== 'undefined' ? window.location.origin : '';
        if (liveTemplateUrl && typeof window !== 'undefined') {
          try {
            targetOrigin = new URL(liveTemplateUrl, window.location.origin).origin;
          } catch { }
        }
        if (targetOrigin) {
          iframeRef.current?.contentWindow?.postMessage(
            { type: 'INK_IVORY_CUSTOM_UPDATE', payload: customPayload },
            targetOrigin
          );
        }
      } catch (err) {
        console.warn('[SharedWebInvitationViewport] Web iframe sync error:', err);
      }
      return;
    }

    if (!webViewRef.current) return;
    try {
      const serialized = JSON.stringify(customPayload);
      const script = `
        (function() {
          try {
            window.postMessage({
              type: 'INK_IVORY_CUSTOM_UPDATE',
              payload: ${serialized}
            }, '*');
          } catch (e) {
            console.error('Bridge sync error:', e);
          }
        })();
        true;
      `;
      webViewRef.current.injectJavaScript(script);
    } catch (err) {
      console.warn('[SharedWebInvitationViewport] Failed to inject custom update:', err);
    }
  }, [customPayload]);

  // Push updates when customPayload changes and webview is ready
  useEffect(() => {
    if (isReady) {
      syncDraftToWeb();
    }
  }, [isReady, customPayload, syncDraftToWeb]);

  // Handle incoming web-to-native messages
  const handleMessage = useCallback((event) => {
    try {
      const rawData = event.nativeEvent?.data;
      if (!rawData) return;

      const data = typeof rawData === 'string' ? JSON.parse(rawData) : rawData;
      const { type, payload } = data;

      switch (type) {
        case 'TEMPLATE_READY':
          setIsReady(true);
          setHasError(false);
          syncDraftToWeb();
          if (typeof onRenderReady === 'function') {
            onRenderReady(payload);
          }
          break;

        case 'INVITATION_UPDATED':
          // Update acknowledged by web renderer
          break;

        case 'DATE_PLANNER_CHOICE_CHANGED':
          // Bidirectional Choice Event from Date Planner WebView
          if (payload && typeof onCustomize === 'function') {
            onCustomize(payload);
          }
          break;

        case 'REQUEST_CUSTOMIZATION':
          if (typeof onCustomize === 'function') {
            onCustomize();
          }
          break;

        case 'REQUEST_CLOSE':
          if (typeof onClose === 'function') {
            onClose();
          }
          break;

        case 'PLAYBACK_REQUEST':
          if (typeof onPlaybackRequest === 'function') {
            onPlaybackRequest(payload);
          }
          break;

        case 'RENDER_ERROR':
          console.warn('[SharedWebInvitationViewport] Web runtime reported error:', payload);
          break;

        default:
          break;
      }
    } catch (e) {
      console.warn('[SharedWebInvitationViewport] Error parsing web message:', e);
    }
  }, [syncDraftToWeb, onCustomize, onClose, onPlaybackRequest, onRenderReady]);

  // Listen for child frame postMessage events on Web platform
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const expectedApiOrigin = (() => {
      try {
        return new URL(String(Config.API_BASE_URL || window.location.origin)).origin;
      } catch {
        return window.location.origin;
      }
    })();
    const onWebMessage = (event) => {
      const isAllowedWebOrigin =
        event.origin === window.location.origin ||
        event.origin === expectedApiOrigin ||
        (__DEV__ &&
          /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/i.test(
            event.origin || ''
          ));
      if (!isAllowedWebOrigin) return;
      const data = event?.data;
      if (!data || typeof data !== 'object') return;
      const { type, payload } = data;
      if (type === 'TEMPLATE_READY' || type === 'INK_IVORY_CHILD_FRAME_READY') {
        setIsReady(true);
        setHasError(false);
        syncDraftToWeb();
        if (typeof onRenderReady === 'function') {
          onRenderReady(payload);
        }
      } else if (type === 'REQUEST_CUSTOMIZATION' && typeof onCustomize === 'function') {
        onCustomize();
      } else if (type === 'REQUEST_CLOSE' && typeof onClose === 'function') {
        onClose();
      } else if (type === 'DATE_PLANNER_CHOICE_CHANGED' && payload && typeof onCustomize === 'function') {
        onCustomize(payload);
      } else if (type === 'PLAYBACK_REQUEST' && typeof onPlaybackRequest === 'function') {
        onPlaybackRequest(payload);
      }
    };
    window.addEventListener('message', onWebMessage);
    return () => window.removeEventListener('message', onWebMessage);
  }, [syncDraftToWeb, onCustomize, onClose, onPlaybackRequest, onRenderReady]);

  // Navigation request safety interceptor (strict origin/hostname matching)
  const handleShouldStartLoadWithRequest = useCallback((request) => {
    const url = request.url || '';
    const apiBase = String(Config.API_BASE_URL || '').trim().replace(/\/+$/, '');

    if (url.startsWith('about:blank') || url.startsWith('data:text/html')) {
      return true;
    }

    try {
      const parsed = new URL(url);
      let apiOrigin = '';
      let apiHost = '';
      if (apiBase) {
        const apiUrl = new URL(apiBase);
        apiOrigin = apiUrl.origin;
        apiHost = apiUrl.hostname;
      }

      if (apiOrigin && parsed.origin === apiOrigin) {
        return true;
      }

      // Allow localhost / LAN only when API_BASE_URL itself is local/dev
      const isLocalApi = ['localhost', '127.0.0.1'].includes(apiHost) || apiHost.startsWith('192.168.');
      if (isLocalApi && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')) {
        return true;
      }

      // External vetted app intent handlers (WhatsApp, Google Maps, Google Calendar)
      const allowedExternalHosts = ['wa.me', 'maps.google.com', 'www.google.com', 'calendar.google.com'];
      if (
        (parsed.protocol === 'https:' && allowedExternalHosts.includes(parsed.hostname)) ||
        parsed.protocol === 'whatsapp:'
      ) {
        Linking.openURL(url).catch((err) =>
          console.warn('[SharedWebInvitationViewport] Could not open external URL:', err)
        );
        return false;
      }
    } catch {
      return false;
    }

    // Block unapproved external navigation & file/javascript schemes
    return false;
  }, []);

  // On Web browsers, render live website /embed route (animations + new mobile themes + stage backdrop)
  if (Platform.OS === 'web') {
    const shouldUseLiveSrc = Boolean(liveTemplateUrl && !useFallbackHtml);
    const webHtml = bundledHtml ? bundledHtml.replace('id="gate"', 'id="gate" style="display:none"') : '';
    return (
      <View style={[styles.container, { backgroundColor: defaultPaletteBg }]}>
        {!shouldUseLiveSrc && !offlineIntroDone ? (
          <MobileIntroOverlay themeKey={templateKey} onComplete={() => setOfflineIntroDone(true)} />
        ) : null}
        <iframe
          ref={iframeRef}
          src={shouldUseLiveSrc ? liveTemplateUrl : undefined}
          srcDoc={shouldUseLiveSrc ? undefined : webHtml}
          onLoad={() => {
            setIsReady(true);
            setHasError(false);
            syncDraftToWeb();
            setTimeout(syncDraftToWeb, 250);
          }}
          onError={() => {
            if (!useFallbackHtml) {
              setUseFallbackHtml(true);
            }
          }}
          style={{
            width: '100%',
            height: '100%',
            border: 'none',
            backgroundColor: defaultPaletteBg,
          }}
          allow="autoplay; encrypted-media; clipboard-write"
          title={defaultTitle}
        />
      </View>
    );
  }

  const nativeSource =
    liveTemplateUrl && !useFallbackHtml
      ? { uri: liveTemplateUrl }
      : { html: bundledHtml, baseUrl: Config.API_BASE_URL || 'http://localhost:3000' };

  return (
    <View style={[styles.container, { backgroundColor: defaultPaletteBg }]}>
      {useFallbackHtml && !offlineIntroDone ? (
        <MobileIntroOverlay themeKey={templateKey} onComplete={() => setOfflineIntroDone(true)} />
      ) : null}
      <WebView
        ref={webViewRef}
        source={nativeSource}
        originWhitelist={
          __DEV__
            ? ['https://*', 'http://*', 'about:blank', 'data:*']
            : ['https://*', 'about:blank', 'data:*']
        }
        javaScriptEnabled={true}
        domStorageEnabled={true}
        allowFileAccess={false}
        allowFileAccessFromFileURLs={false}
        allowUniversalAccessFromFileURLs={false}
        scalesPageToFit={true}
        scrollEnabled={true}
        bounces={false}
        allowsInlineMediaPlayback={true}
        mediaPlaybackRequiresUserAction={false}
        onMessage={handleMessage}
        onShouldStartLoadWithRequest={handleShouldStartLoadWithRequest}
        onLoadStart={() => setHasError(false)}
        onLoadEnd={() => {
          setIsReady(true);
          syncDraftToWeb();
        }}
        onHttpError={() => {
          if (!useFallbackHtml) {
            setUseFallbackHtml(true);
          }
        }}
        onError={(syntheticEvent) => {
          const { nativeEvent } = syntheticEvent;
          if (!useFallbackHtml) {
            console.warn('[SharedWebInvitationViewport] Falling back to bundled template:', nativeEvent?.description);
            setUseFallbackHtml(true);
            setHasError(false);
            return;
          }
          console.warn('[SharedWebInvitationViewport] WebView load error:', nativeEvent);
          setHasError(true);
          setErrorMessage(nativeEvent.description || 'Failed to render invitation template');
        }}
        style={styles.webView}
      />

      {/* Loading Indicator Overlay */}
      {!isReady && !hasError && (
        <View style={[styles.loadingOverlay, { backgroundColor: defaultPaletteBg }]}>
          <ActivityIndicator size="large" color={Colors.primary || '#D7B875'} />
          <Text style={styles.loadingText}>Loading {defaultTitle}...</Text>
        </View>
      )}

      {/* Error Fallback Overlay */}
      {hasError && (
        <View style={styles.errorOverlay}>
          <Text style={styles.errorTitle}>Unable to display invitation</Text>
          <Text style={styles.errorSubtitle}>{errorMessage}</Text>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={() => {
              setHasError(false);
              webViewRef.current?.reload();
            }}
          >
            <Text style={styles.retryBtnText}>Retry Loading</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
  },
  webView: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#D7B875',
    fontFamily: Platform.select({ ios: 'Georgia', android: 'serif' }),
  },
  errorOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#1E1E1E',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    zIndex: 11,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  errorSubtitle: {
    fontSize: 13,
    color: '#BBBBBB',
    textAlign: 'center',
    marginBottom: 16,
  },
  retryBtn: {
    backgroundColor: '#D7B875',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  retryBtnText: {
    color: '#1E1E1E',
    fontWeight: '700',
    fontSize: 14,
  },
});
