import React from 'react';
import { SharedWebInvitationViewport } from './SharedWebInvitationViewport';
import { UdaipurPaperPalaceEngine } from './engines/UdaipurPaperPalaceEngine';
import { RoyalMultiSlidePresentation } from '../preview/RoyalMultiSlidePresentation';

/**
 * TemplateRendererRouter
 * 
 * Clean, extensible template-selection router dispatching each template
 * identifier to its dedicated visual rendering engine.
 * 
 * - Template 04 (Udaipur Paper Palace) -> Pilot SharedWebInvitationViewport (Option D Hybrid)
 *   Fallback available: UdaipurPaperPalaceEngine
 * - Template 01 (Royal Navy) & baselines -> RoyalMultiSlidePresentation
 */
export function TemplateRendererRouter({
  template,
  draftData,
  onCustomize,
  isEditable = false,
  initialGateOpen = false,
  initialSlide = 0,
}) {
  // Controlled Testing Flag: set preferNative to force offline native multi-slide fallback
  const preferNative = Boolean(
    template?.preferNative || draftData?.preferNative || false
  );

  // Route ALL templates (including any newly added VPS templates) through the live server-driven WebView host
  if (!preferNative) {
    return (
      <SharedWebInvitationViewport
        template={template}
        draftData={draftData}
        onCustomize={onCustomize}
        isEditable={isEditable}
      />
    );
  }

  // Native multi-slide fallback engine when preferNative is explicitly requested
  return (
    <RoyalMultiSlidePresentation
      template={template}
      draftData={draftData}
      onCustomize={onCustomize}
      isEditable={isEditable}
    />
  );
}
