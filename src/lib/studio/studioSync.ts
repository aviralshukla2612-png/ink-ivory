'use client';

import { useEffect } from 'react';

export interface StudioActiveSectionPayload {
  section:
    | 'names'
    | 'hero'
    | 'photo'
    | 'ringsPhoto'
    | 'venuePhoto'
    | 'endPhoto'
    | 'when_where'
    | 'details'
    | 'event'
    | 'family'
    | 'words'
    | 'letter'
    | 'wish'
    | 'story'
    | 'memory'
    | 'gallery'
    | 'rsvp';
  itemIndex?: number;
  eventIndex?: number;
  preferPhoto?: boolean;
  slotId?: string;
}

export interface ScrollSyncTarget {
  id: string;
  section: StudioActiveSectionPayload['section'];
  itemIndex?: number;
  eventIndex?: number;
  preferPhoto?: boolean;
  priority?: number;
}

let suppressUntilMs = 0;

/** Call right before programmatic scrollIntoView triggered by Studio's INK_IVORY_FOCUS_SECTION. */
export function suppressStudioReverseSync(durationMs = 950) {
  suppressUntilMs = Date.now() + durationMs;
}

export function isStudioReverseSyncSuppressed(): boolean {
  return Date.now() < suppressUntilMs;
}

/** Notify parent Customize Studio which section/image the user is viewing on the left preview. */
export function reportStudioActiveSection(
  enabled: boolean,
  payload: StudioActiveSectionPayload
) {
  if (!enabled || typeof window === 'undefined' || window.parent === window) return;
  if (isStudioReverseSyncSuppressed()) return;
  try {
    window.parent.postMessage(
      {
        type: 'INK_IVORY_PREVIEW_ACTIVE_SECTION',
        payload,
      },
      window.location.origin
    );
  } catch {
    // Ignore cross-origin frame postMessage failures
  }
}

/**
 * Watches scrollable sections/items in `isStudio` mode and reports whichever slot
 * is centered in the preview viewport back to Customize Studio so the right panel opens
 * the matching accordion and highlights the exact upload box.
 */
export function useStudioScrollSync(
  enabled: boolean,
  targets: ScrollSyncTarget[],
  deps: unknown[] = []
) {
  useEffect(() => {
    if (!enabled || typeof window === 'undefined' || window.parent === window) return;

    let rafId = 0;
    let lastEmittedKey = '';
    let hasUserScrolled = false;

    const evaluateActiveTarget = () => {
      rafId = 0;
      if (!hasUserScrolled || isStudioReverseSyncSuppressed()) return;

      const vh = window.innerHeight || document.documentElement.clientHeight || 680;
      const focusY = vh * 0.42;

      let bestTarget: ScrollSyncTarget | null = null;
      let bestScore = Infinity;

      for (const target of targets) {
        const el = document.getElementById(target.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.height <= 0 || rect.bottom < 30 || rect.top > vh - 30) continue;

        const containsFocus = rect.top <= focusY && rect.bottom >= focusY;
        const center = (rect.top + rect.bottom) / 2;
        const dist = Math.abs(center - focusY);
        const specificityBonus = target.priority ?? (target.itemIndex !== undefined || target.eventIndex !== undefined ? 260 : 0);
        const score = (containsFocus ? 0 : 400) + dist - specificityBonus;

        if (score < bestScore) {
          bestScore = score;
          bestTarget = target;
        }
      }

      if (!bestTarget) return;
      const nextKey = `${bestTarget.section}:${bestTarget.itemIndex ?? ''}:${bestTarget.eventIndex ?? ''}:${bestTarget.id}`;
      if (nextKey === lastEmittedKey) return;
      lastEmittedKey = nextKey;

      reportStudioActiveSection(true, {
        section: bestTarget.section,
        itemIndex: bestTarget.itemIndex,
        eventIndex: bestTarget.eventIndex,
        preferPhoto: bestTarget.preferPhoto,
      });
    };

    const scheduleCheck = () => {
      if (isStudioReverseSyncSuppressed()) return;
      hasUserScrolled = true;
      if (rafId) return;
      rafId = requestAnimationFrame(evaluateActiveTarget);
    };

    window.addEventListener('scroll', scheduleCheck, { passive: true, capture: true });
    window.addEventListener('wheel', scheduleCheck, { passive: true });
    window.addEventListener('touchmove', scheduleCheck, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleCheck, true);
      window.removeEventListener('wheel', scheduleCheck);
      window.removeEventListener('touchmove', scheduleCheck);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, ...deps]);
}
