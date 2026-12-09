/**
 * Canonical Template Themes & Design Tokens
 * 
 * Defines authentic color palettes, typography tokens, border geometries,
 * and aesthetic rules mapped 1:1 to website reference implementations.
 */

export const TemplateThemes = {
  // Template 04: Tara & Kabir — The Grand Udaipur Palace Wedding
  'tpl-wedding-paper-palace-04': {
    id: 'tpl-wedding-paper-palace-04',
    name: 'The Grand Udaipur Palace Wedding',
    colors: {
      desk: '#f4d6cc',          // Blush peach desk background
      bg: '#fff6ea',            // Warm cream paper
      paper: '#fffaf1',         // Card surface
      ink: '#5a3a3a',           // Deep warm ink text
      plum: '#a24a6a',          // Signature plum wine accent
      sage: '#9cb591',          // Sage green door / botanical accent
      peach: '#f4cba9',         // Arch outer rim
      pink: '#eaa9b8',          // Arch middle rim
      mint: '#c9e6dc',          // Secondary pastel accent
      line: '#e6d3b8',          // Delicate paper border
      gold: '#d8b479',          // Shimmering foil highlight
      goldBorder: '#e2c28a',    // Architectural door trim
      doorGreen: '#8fae88',     // Door outer surface
      doorDark: '#5f7f5a',      // Door inner edge
      cardBg: '#fffaf0',        // Invitation card fill
      cardShadow: 'rgba(162, 74, 106, 0.15)',
    },
    fonts: {
      script: 'GreatVibes',                       // Cursive wedding calligraphy
      heading: 'Baloo2-Bold',                     // Modern Indian royal sans
      subheading: 'Baloo2-SemiBold',
      serifHeading: 'CormorantGaramond-Bold',     // Classical editorial serif
      serifBody: 'CormorantGaramond-Regular',
      serifItalic: 'CormorantGaramond-Regular',
      caps: 'Baloo2-Bold',
    },
    borders: {
      archOuterRadius: 999,
      cardRadius: 24,
      pillRadius: 30,
    },
  },

  // Template 01: Aarav & Riya — The Royal Navy Wedding
  'tpl-wedding-navy-01': {
    id: 'tpl-wedding-navy-01',
    name: 'The Royal Navy Wedding',
    colors: {
      desk: '#0F1219',
      bg: '#121E35',            // Imperial Navy
      paper: '#182744',
      ink: '#EDE2CF',           // Champagne Cream text
      plum: '#D7B875',          // Royal Gold
      sage: '#2A3C5E',
      peach: '#B88E4B',
      pink: '#8C6C38',
      mint: '#1C2C4A',
      line: '#D7B875',
      gold: '#D7B875',
      goldBorder: '#D7B875',
      doorGreen: '#121E35',
      doorDark: '#080E1A',
      cardBg: '#121E35',
      cardShadow: 'rgba(0, 0, 0, 0.5)',
    },
    fonts: {
      script: 'CinzelDecorative-Bold',
      heading: 'CormorantGaramond-Bold',
      subheading: 'CormorantGaramond-SemiBold',
      serifHeading: 'CormorantGaramond-Bold',
      serifBody: 'CormorantGaramond-Regular',
      serifItalic: 'CormorantGaramond-Regular',
      caps: 'CormorantGaramond-Bold',
    },
    borders: {
      archOuterRadius: 240,
      cardRadius: 20,
      pillRadius: 999,
    },
  },

  // Template 02: Arjun & Sia — Royal Lake Palace Heritage
  'tpl-anniversary-gold-02': {
    id: 'tpl-anniversary-gold-02',
    name: 'Royal Lake Palace Heritage',
    colors: {
      desk: '#14201a',
      bg: '#22332a',            // Dark Forest Green
      paper: '#f8f2e2',
      ink: '#2a3a2e',
      plum: '#7b1d36',
      sage: '#34473a',
      peach: '#f0a020',
      pink: '#c4244d',
      mint: '#21574a',
      line: '#d9a441',
      gold: '#d9a441',
      goldBorder: '#b9842a',
      doorGreen: '#21574a',
      doorDark: '#10302a',
      cardBg: '#f8f2e2',
      cardShadow: 'rgba(0, 0, 0, 0.4)',
    },
    fonts: {
      script: 'PlayfairDisplay-Bold',
      heading: 'PlayfairDisplay-Bold',
      subheading: 'CormorantGaramond-SemiBold',
      serifHeading: 'CormorantGaramond-Bold',
      serifBody: 'CormorantGaramond-Regular',
      serifItalic: 'CormorantGaramond-Regular',
      caps: 'PlayfairDisplay-Regular',
    },
    borders: {
      archOuterRadius: 200,
      cardRadius: 24,
      pillRadius: 999,
    },
  },

  // Template 03: Thirumanam — South Indian Temple Wedding
  'tpl-wedding-temple-03': {
    id: 'tpl-wedding-temple-03',
    name: 'Thirumanam Temple Wedding',
    colors: {
      desk: '#040d0a',
      bg: '#06201a',            // Emerald Silk Night
      paper: '#fbf5e6',
      ink: '#1f2a1c',
      plum: '#6a0d20',          // Crimson
      sage: '#124a38',
      peach: '#f7de8a',
      pink: '#c92a3e',
      mint: '#0d382c',
      line: '#d9a521',
      gold: '#d9a521',
      goldBorder: '#a87819',
      doorGreen: '#0d382c',
      doorDark: '#061510',
      cardBg: '#fbf5e6',
      cardShadow: 'rgba(0, 0, 0, 0.5)',
    },
    fonts: {
      script: 'CinzelDecorative-Bold',
      heading: 'CinzelDecorative-Bold',
      subheading: 'CormorantGaramond-Bold',
      serifHeading: 'CormorantGaramond-Bold',
      serifBody: 'CormorantGaramond-Regular',
      serifItalic: 'CormorantGaramond-Regular',
      caps: 'CormorantGaramond-Bold',
    },
    borders: {
      archOuterRadius: 200,
      cardRadius: 24,
      pillRadius: 999,
    },
  },

  // Template 06: Raghav & Ananya — Lakeside Terrace Palace Wedding
  'tpl-wedding-terrace-06': {
    id: 'tpl-wedding-terrace-06',
    name: 'Lakeside Terrace Palace',
    colors: {
      desk: '#28151f',
      bg: '#f6e7df',
      paper: '#fffaf5',
      ink: '#3a1f2b',
      plum: '#b3245f',
      sage: '#5c8f68',
      peach: '#f4cba9',
      pink: '#e5497f',
      mint: '#e6efe4',
      line: '#c9a24b',
      gold: '#c9a24b',
      goldBorder: '#c9a24b',
      doorGreen: '#d998a8',
      doorDark: '#9c1c52',
      cardBg: '#fffaf5',
      cardShadow: 'rgba(58, 31, 43, 0.25)',
    },
    fonts: {
      script: 'CormorantGaramond-Bold',
      heading: 'Baloo2-Bold',
      subheading: 'Baloo2-SemiBold',
      serifHeading: 'CormorantGaramond-Bold',
      serifBody: 'CormorantGaramond-Regular',
      serifItalic: 'CormorantGaramond-Regular',
      caps: 'Baloo2-Bold',
    },
    borders: {
      archOuterRadius: 200,
      cardRadius: 24,
      pillRadius: 999,
    },
  },

  // Template 07: Shanaya & Faran — Royal Mughal Archway Wedding
  'tpl-wedding-mughal-07': {
    id: 'tpl-wedding-mughal-07',
    name: 'Royal Mughal Archway',
    colors: {
      desk: '#2b1f1a',
      bg: '#ede1d3',
      paper: '#f8efe4',
      ink: '#5e4742',
      plum: '#9c5b53',
      sage: '#8c9684',
      peach: '#f4d9c6',
      pink: '#d4a39a',
      mint: '#efe4d8',
      line: '#c6a895',
      gold: '#c29b70',
      goldBorder: '#c29b70',
      doorGreen: '#d9c2ae',
      doorDark: '#8e5a58',
      cardBg: '#f8efe4',
      cardShadow: 'rgba(68, 42, 28, 0.24)',
    },
    fonts: {
      script: 'GreatVibes-Regular',
      heading: 'CormorantGaramond-Bold',
      subheading: 'CormorantGaramond-Regular',
      serifHeading: 'CormorantGaramond-Bold',
      serifBody: 'CormorantGaramond-Regular',
      serifItalic: 'CormorantGaramond-Regular',
      caps: 'CormorantGaramond-Bold',
    },
    borders: {
      archOuterRadius: 200,
      cardRadius: 24,
      pillRadius: 999,
    },
  },

  // Template 08: Shreya & Jay — Royal Jaipur Palace Animated Story
  'tpl-wedding-jaipur-08': {
    id: 'tpl-wedding-jaipur-08',
    name: 'Royal Jaipur Palace Story',
    colors: {
      desk: '#0e0809',
      bg: '#fff6e4',
      paper: '#fffaf0',
      ink: '#5b4637',
      plum: '#8c1130',
      sage: '#7d6b5a',
      peach: '#f6e3be',
      pink: '#d9537b',
      mint: '#f7ead2',
      line: '#e5c78d',
      gold: '#d4a54c',
      goldBorder: '#d4a54c',
      doorGreen: '#8c1130',
      doorDark: '#5e2a25',
      cardBg: '#fff6e4',
      cardShadow: 'rgba(40, 10, 0, 0.34)',
    },
    fonts: {
      script: 'GreatVibes-Regular',
      heading: 'PlayfairDisplay-Regular',
      subheading: 'CormorantGaramond-Bold',
      serifHeading: 'PlayfairDisplay-Regular',
      serifBody: 'CormorantGaramond-Regular',
      serifItalic: 'CormorantGaramond-Regular',
      caps: 'CormorantGaramond-Bold',
    },
    borders: {
      archOuterRadius: 200,
      cardRadius: 24,
      pillRadius: 999,
    },
  },

  // Template 09: Rachelle & Michael — Black & Gold Editorial Video Wedding
  'tpl-wedding-editorial-09': {
    id: 'tpl-wedding-editorial-09',
    name: 'Black & Gold Editorial Video',
    colors: {
      desk: '#E8E1D5',
      bg: '#181615',
      paper: '#F9F6F2',
      ink: '#161513',
      plum: '#181615',
      sage: '#8A7B68',
      peach: '#E8DFD1',
      pink: '#C4A25A',
      mint: '#F5F1EB',
      line: '#D4C6B2',
      gold: '#C4A25A',
      goldBorder: '#C4A25A',
      doorGreen: '#1E1D1C',
      doorDark: '#121110',
      cardBg: '#F9F6F2',
      cardShadow: 'rgba(20, 16, 12, 0.34)',
    },
    fonts: {
      script: 'GreatVibes-Regular',
      heading: 'CormorantGaramond-Regular',
      subheading: 'CormorantGaramond-Regular',
      serifHeading: 'CormorantGaramond-Regular',
      serifBody: 'CormorantGaramond-Regular',
      serifItalic: 'CormorantGaramond-Regular',
      caps: 'CormorantGaramond-Bold',
    },
    borders: {
      archOuterRadius: 200,
      cardRadius: 28,
      pillRadius: 999,
    },
  },

  // Template 10: Rahul & Soniya — Royal Lotus Animated Wedding Story
  'tpl-wedding-storybook-10': {
    id: 'tpl-wedding-storybook-10',
    name: 'Royal Lotus Animated Story',
    colors: {
      desk: '#120B08',
      bg: '#120B08',
      paper: '#FFFAF0',
      ink: '#2A2118',
      plum: '#C1121F',
      sage: '#1F6B44',
      peach: '#F1DBA4',
      pink: '#F48FB1',
      mint: '#F8EBBF',
      line: '#C9A24A',
      gold: '#C9A24A',
      goldBorder: '#C9A24A',
      doorGreen: '#4F2C19',
      doorDark: '#2B160B',
      cardBg: '#FFFAF0',
      cardShadow: 'rgba(18, 11, 8, 0.45)',
    },
    fonts: {
      script: 'GreatVibes-Regular',
      heading: 'CormorantGaramond-Bold',
      subheading: 'CormorantGaramond-Regular',
      serifHeading: 'CormorantGaramond-Bold',
      serifBody: 'CormorantGaramond-Regular',
      serifItalic: 'CormorantGaramond-Regular',
      caps: 'CormorantGaramond-Bold',
    },
    borders: {
      archOuterRadius: 200,
      cardRadius: 24,
      pillRadius: 999,
    },
  },
};

/**
 * Resolves theme configuration for any given template ID or draft
 */
export function getTemplateTheme(templateId) {
  const id = String(templateId || '').toLowerCase();

  if (id.includes('template-10') || id.includes('storybook-10') || id.includes('lotus-temple-animated')) {
    return TemplateThemes['tpl-wedding-storybook-10'];
  }
  if (id.includes('template-09') || id.includes('editorial-09') || id.includes('black-gold-editorial')) {
    return TemplateThemes['tpl-wedding-editorial-09'];
  }
  if (id.includes('template-08') || id.includes('jaipur-08') || id.includes('royal-jaipur')) {
    return TemplateThemes['tpl-wedding-jaipur-08'];
  }
  if (id.includes('template-07') || id.includes('mughal-07') || id.includes('mughal-archway')) {
    return TemplateThemes['tpl-wedding-mughal-07'];
  }
  if (id.includes('06') || id.includes('terrace') || id.includes('lakeside')) {
    return TemplateThemes['tpl-wedding-terrace-06'];
  }
  if (id.includes('palace-04') || id.includes('udaipur') || id.includes('paper-palace')) {
    return TemplateThemes['tpl-wedding-paper-palace-04'];
  }
  if (id.includes('lake') || id.includes('anniversary-gold-02') || id.includes('arjun')) {
    return TemplateThemes['tpl-anniversary-gold-02'];
  }
  if (id.includes('thirumanam') || id.includes('temple') || id.includes('garden-03')) {
    return TemplateThemes['tpl-wedding-temple-03'];
  }
  // Default to Navy Royal
  return TemplateThemes['tpl-wedding-navy-01'];
}
