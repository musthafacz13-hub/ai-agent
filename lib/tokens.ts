export const designTokens = {
  colors: {
    light: {
      bgMain: '#FAF9F6',
      bgSurface: '#FFFFFF',
      bgMuted: '#F4F2ED',
      bgHover: '#F0EFEB',
      textPrimary: '#262624',
      textSecondary: '#85847F',
      accent: '#D97757',
      borderSubtle: '#EAE8E3',
    },
    dark: {
      bgMain: '#1F1E1C',
      bgSurface: '#282724',
      bgMuted: '#242320',
      bgHover: '#31302C',
      textPrimary: '#ECEAE4',
      textSecondary: '#9F9D96',
      accent: '#DF8262',
      borderSubtle: '#363530',
    },
  },
  spacing: {
    sidebarWidth: 264,
    sidebarCollapsedWidth: 64,
    composerMaxWidth: 760,
    readingMaxWidth: 740,
    containerMaxWidth: 1120,
  },
  radii: {
    sm: '6px',
    md: '10px',
    lg: '14px',
    xl: '18px',
  },
  motion: {
    easeEditorial: [0.16, 1, 0.3, 1] as const,
    durationFast: 0.16,
    durationNormal: 0.24,
  },
} as const;
