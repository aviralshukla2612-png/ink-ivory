'use client';

import React from 'react';
import type { StageBackdropTheme } from '@/lib/studio/stageBackdrop';

interface StageBackdropLayerProps {
  theme: StageBackdropTheme;
  /** 'modal' optimizes for full-viewport Showcase Modal; 'studio' anchors decorative wings inside the narrower left column */
  variant?: 'modal' | 'studio';
}

export const StageBackdropLayer: React.FC<StageBackdropLayerProps> = ({
  theme,
  variant = 'modal',
}) => {
  const bgStyle: React.CSSProperties = {
    backgroundImage: `url('${theme.imageUrl}')`,
  };

  const leftMaskStyle: React.CSSProperties = {
    ...bgStyle,
    backgroundSize: 'auto 100%',
    backgroundPosition: 'left center',
    WebkitMaskImage: 'linear-gradient(to right, #000 66%, transparent 96%)',
    maskImage: 'linear-gradient(to right, #000 66%, transparent 96%)',
  };

  const rightMaskStyle: React.CSSProperties = {
    ...bgStyle,
    backgroundSize: 'auto 100%',
    backgroundPosition: 'right center',
    WebkitMaskImage: 'linear-gradient(to left, #000 66%, transparent 96%)',
    maskImage: 'linear-gradient(to left, #000 66%, transparent 96%)',
  };

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none hidden sm:block absolute inset-0 overflow-hidden select-none"
      style={{ backgroundColor: theme.baseColor }}
    >
      {/* Full-bleed crisp base canvas (exact fit on 16:9 widescreens) */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={bgStyle}
      />

      {/* Wing anchors preserve the left/right pillars, florals & candles on narrower split columns or laptop windows */}
      {variant === 'studio' ? (
        <>
          <div className="absolute inset-y-0 left-0 w-1/2 bg-no-repeat" style={leftMaskStyle} />
          <div className="absolute inset-y-0 right-0 w-1/2 bg-no-repeat" style={rightMaskStyle} />
        </>
      ) : (
        <>
          <div className="xl:hidden absolute inset-y-0 left-0 w-1/2 bg-no-repeat" style={leftMaskStyle} />
          <div className="xl:hidden absolute inset-y-0 right-0 w-1/2 bg-no-repeat" style={rightMaskStyle} />
        </>
      )}
    </div>
  );
};
