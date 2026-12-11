import type { CSSProperties } from 'react';

export type StageThemeKey =
  | 'template-01'
  | 'template-02'
  | 'template-03'
  | 'template-04'
  | 'template-05'
  | 'template-06'
  | 'template-07'
  | 'template-08'
  | 'template-09'
  | 'template-10'
  | 'template-11'
  | 'birthday'
  | 'valentine'
  | 'date-planner';

export interface StageBackdropTheme {
  key: StageThemeKey;
  imageUrl: string;
  baseColor: string;
  isLight: boolean;
  // Explicit inline style tokens so Tailwind purger never drops variant styles in src/lib/
  modalBackdropStyle: CSSProperties;
  modalHeaderStyle: CSSProperties;
  modalControlStyle: CSSProperties;
  modalNavDividerStyle: CSSProperties;
  modalTitleStyle: CSSProperties;
  modalSwitchBoxStyle: CSSProperties;
  modalSwitchInactiveStyle: CSSProperties;
  modalCueStyle: CSSProperties;
  studioBadgeStyle: CSSProperties;
  studioBadgeIconColor: string;
  studioLinkStyle: CSSProperties;
  studioNoteStyle: CSSProperties;
  phoneFrameStyle: CSSProperties;
}

const LIGHT_CHROME = {
  isLight: true,
  modalHeaderStyle: {
    backgroundColor: 'rgba(252, 248, 242, 0.96)',
    borderColor: '#E2D3BC',
    color: '#2D2016',
    boxShadow: '0 1px 0 rgba(140, 104, 54, 0.08)',
  },
  modalControlStyle: {
    backgroundColor: '#F3E9D8',
    borderColor: '#DBC8A8',
    color: '#3F2D1D',
  },
  modalNavDividerStyle: { color: '#9C8365' },
  modalTitleStyle: { color: '#3F2D1D' },
  modalSwitchBoxStyle: {
    backgroundColor: '#EFE4D2',
    borderColor: '#D8C3A3',
  },
  modalSwitchInactiveStyle: { color: '#6A523B' },
  modalCueStyle: {
    backgroundColor: 'rgba(255, 252, 247, 0.95)',
    borderColor: 'rgba(166, 128, 72, 0.48)',
    color: '#3A2818',
    boxShadow: '0 8px 24px rgba(62, 40, 18, 0.18)',
  },
  studioBadgeStyle: {
    backgroundColor: 'rgba(255, 252, 247, 0.94)',
    borderColor: 'rgba(166, 128, 72, 0.45)',
    color: '#3B2A1A',
    boxShadow: '0 6px 20px rgba(60, 38, 16, 0.16)',
  },
  studioBadgeIconColor: '#A6782E',
  studioLinkStyle: {
    backgroundColor: 'rgba(255, 252, 247, 0.95)',
    borderColor: 'rgba(166, 128, 72, 0.52)',
    color: '#3E2C1B',
    boxShadow: '0 8px 22px rgba(60, 38, 16, 0.16)',
  },
  studioNoteStyle: {
    backgroundColor: 'rgba(255, 252, 247, 0.92)',
    borderColor: 'rgba(196, 164, 114, 0.5)',
    color: '#4E3924',
    boxShadow: '0 4px 12px rgba(60, 38, 16, 0.1)',
  },
  phoneFrameStyle: {
    borderColor: '#221A15',
    boxShadow:
      '0 26px 65px rgba(48, 30, 14, 0.34), 0 6px 18px rgba(48, 30, 14, 0.18)',
  },
};

function makeDarkChrome(surfaceHex: string, borderHex: string) {
  return {
    isLight: false,
    modalHeaderStyle: {
      backgroundColor: surfaceHex,
      borderColor: borderHex,
      color: '#F8F4EC',
    },
    modalControlStyle: {
      backgroundColor: 'rgba(255, 255, 255, 0.08)',
      borderColor: 'rgba(229, 168, 66, 0.3)',
      color: '#F2E3C4',
    },
    modalNavDividerStyle: { color: 'rgba(242, 227, 196, 0.4)' },
    modalTitleStyle: { color: '#F2E3C4' },
    modalSwitchBoxStyle: {
      backgroundColor: 'rgba(0, 0, 0, 0.28)',
      borderColor: 'rgba(229, 168, 66, 0.32)',
    },
    modalSwitchInactiveStyle: { color: '#CEBD9F' },
    modalCueStyle: {
      backgroundColor: 'rgba(18, 13, 11, 0.92)',
      borderColor: 'rgba(229, 168, 66, 0.45)',
      color: '#F5E4C3',
      boxShadow: '0 10px 28px rgba(0, 0, 0, 0.65)',
    },
    studioBadgeStyle: {
      backgroundColor: 'rgba(18, 13, 11, 0.92)',
      borderColor: 'rgba(229, 168, 66, 0.44)',
      color: '#F5E4C3',
      boxShadow: '0 8px 24px rgba(0, 0, 0, 0.55)',
    },
    studioBadgeIconColor: '#E5A842',
    studioLinkStyle: {
      backgroundColor: 'rgba(18, 13, 11, 0.94)',
      borderColor: 'rgba(214, 180, 119, 0.55)',
      color: '#F5E4C3',
      boxShadow: '0 8px 24px rgba(0, 0, 0, 0.6)',
    },
    studioNoteStyle: {
      backgroundColor: 'rgba(18, 13, 11, 0.9)',
      borderColor: 'rgba(201, 162, 75, 0.32)',
      color: '#EADCC2',
      boxShadow: '0 4px 14px rgba(0, 0, 0, 0.45)',
    },
    phoneFrameStyle: {
      borderColor: '#181F2C',
      boxShadow:
        '0 28px 70px rgba(0, 0, 0, 0.86), 0 0 0 1px rgba(229, 168, 66, 0.18)',
    },
  };
}

const STAGE_THEMES: Record<StageThemeKey, StageBackdropTheme> = {
  'template-01': {
    key: 'template-01',
    imageUrl: '/stage-bgs/template-01.jpg',
    baseColor: '#140F0B',
    modalBackdropStyle: { backgroundColor: '#140F0B', color: '#F8F4EC' },
    ...makeDarkChrome('#130E0B', '#3B2B1C'),
  },
  'template-02': {
    key: 'template-02',
    imageUrl: '/stage-bgs/template-02.jpg',
    baseColor: '#FAF0EA',
    modalBackdropStyle: { backgroundColor: '#FAF0EA', color: '#2D2016' },
    ...LIGHT_CHROME,
  },
  'template-03': {
    key: 'template-03',
    imageUrl: '/stage-bgs/template-03.jpg',
    baseColor: '#211011',
    modalBackdropStyle: { backgroundColor: '#211011', color: '#F8F4EC' },
    ...makeDarkChrome('#1D0D0F', '#4A2528'),
  },
  'template-04': {
    key: 'template-04',
    imageUrl: '/stage-bgs/template-04.jpg',
    baseColor: '#EAE0CE',
    modalBackdropStyle: { backgroundColor: '#EAE0CE', color: '#2D2016' },
    ...LIGHT_CHROME,
  },
  'template-05': {
    key: 'template-05',
    imageUrl: '/stage-bgs/template-05.jpg',
    baseColor: '#FCF3F4',
    modalBackdropStyle: { backgroundColor: '#FCF3F4', color: '#2D2016' },
    ...LIGHT_CHROME,
  },
  'template-06': {
    key: 'template-06',
    imageUrl: '/stage-bgs/template-06.jpg',
    baseColor: '#F6E7DF',
    modalBackdropStyle: { backgroundColor: '#F6E7DF', color: '#3A1F2B' },
    ...LIGHT_CHROME,
  },
  'template-07': {
    key: 'template-07',
    imageUrl: '/stage-bgs/template-07.jpg',
    baseColor: '#EDE1D3',
    modalBackdropStyle: { backgroundColor: '#EDE1D3', color: '#5E4742' },
    ...LIGHT_CHROME,
  },
  'template-08': {
    key: 'template-08',
    imageUrl: '/stage-bgs/template-08.jpg',
    baseColor: '#1B0E11',
    modalBackdropStyle: { backgroundColor: '#1B0E11', color: '#FFF6E4' },
    ...makeDarkChrome('#180C0E', '#573322'),
  },
  'template-09': {
    key: 'template-09',
    imageUrl: '/stage-bgs/template-09.jpg',
    baseColor: '#E8E1D5',
    modalBackdropStyle: { backgroundColor: '#E8E1D5', color: '#1F1B18' },
    ...LIGHT_CHROME,
  },
  'template-10': {
    key: 'template-10',
    imageUrl: '/stage-bgs/template-10.jpg',
    baseColor: '#120B08',
    modalBackdropStyle: { backgroundColor: '#120B08', color: '#FFF6E4' },
    ...makeDarkChrome('#180E09', '#6B4922'),
  },
  'template-11': {
    key: 'template-11',
    imageUrl: '/stage-bgs/template-11.jpg',
    baseColor: '#080C10',
    modalBackdropStyle: { backgroundColor: '#080C10', color: '#EEF3F8' },
    ...makeDarkChrome('#0C1117', '#3E4B5A'),
  },
  birthday: {
    key: 'birthday',
    imageUrl: '/stage-bgs/birthday.jpg',
    baseColor: '#FFF3EE',
    modalBackdropStyle: { backgroundColor: '#FFF3EE', color: '#2D2016' },
    ...LIGHT_CHROME,
  },
  valentine: {
    key: 'valentine',
    imageUrl: '/stage-bgs/valentine.jpg',
    baseColor: '#2D0D16',
    modalBackdropStyle: { backgroundColor: '#2D0D16', color: '#FBF2F4' },
    ...makeDarkChrome('#250A12', '#541C2B'),
  },
  'date-planner': {
    key: 'date-planner',
    imageUrl: '/stage-bgs/date-planner.jpg',
    baseColor: '#F9ECE7',
    modalBackdropStyle: { backgroundColor: '#F9ECE7', color: '#2D2016' },
    ...LIGHT_CHROME,
  },
};

export function resolveStageBackdrop(identifier?: string | null): StageBackdropTheme {
  const s = String(identifier || '').toLowerCase();
  if (
    s.includes('template-11') ||
    s.includes('tpl-wedding-sheesh-mahal-11') ||
    s.includes('sheesh-mahal')
  ) {
    return STAGE_THEMES['template-11'];
  }
  if (
    s.includes('template-10') ||
    s.includes('tpl-wedding-storybook-10') ||
    s.includes('lotus-temple-animated') ||
    s.includes('storybook-10')
  ) {
    return STAGE_THEMES['template-10'];
  }
  if (
    s.includes('template-09') ||
    s.includes('tpl-wedding-editorial-09') ||
    s.includes('black-gold-editorial') ||
    s.includes('editorial-09')
  ) {
    return STAGE_THEMES['template-09'];
  }
  if (
    s.includes('template-08') ||
    s.includes('tpl-wedding-jaipur-08') ||
    s.includes('royal-jaipur-palace') ||
    s.includes('jaipur-08')
  ) {
    return STAGE_THEMES['template-08'];
  }
  if (
    s.includes('template-07') ||
    s.includes('tpl-wedding-mughal-07') ||
    s.includes('royal-mughal-archway') ||
    s.includes('mughal-archway')
  ) {
    return STAGE_THEMES['template-07'];
  }
  if (
    s.includes('template-06') ||
    s.includes('tpl-wedding-terrace-06') ||
    s.includes('royal-terrace-palace') ||
    s.includes('lakeside-palace') ||
    s.includes('terrace-06')
  ) {
    return STAGE_THEMES['template-06'];
  }
  if (
    s.includes('template-02') ||
    s.includes('tpl-anniversary-gold-02') ||
    s.includes('golden-botanical-anniversary')
  ) {
    return STAGE_THEMES['template-02'];
  }
  if (
    s.includes('template-03') ||
    s.includes('tpl-engagement-garden-03') ||
    s.includes('thirumanam')
  ) {
    return STAGE_THEMES['template-03'];
  }
  if (
    s.includes('template-04') ||
    s.includes('tpl-wedding-paper-palace-04') ||
    s.includes('paper-palace')
  ) {
    return STAGE_THEMES['template-04'];
  }
  if (
    s.includes('template-05') ||
    s.includes('tpl-wedding-south-indian-05') ||
    s.includes('traditional-south-indian')
  ) {
    return STAGE_THEMES['template-05'];
  }
  if (s.includes('birthday') || s.includes('tpl-birthday')) {
    return STAGE_THEMES.birthday;
  }
  if (s.includes('valentine') || s.includes('tpl-valentine')) {
    return STAGE_THEMES.valentine;
  }
  if (s.includes('date-planner') || s.includes('tpl-date-planner')) {
    return STAGE_THEMES['date-planner'];
  }
  return STAGE_THEMES['template-01'];
}
