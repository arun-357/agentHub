export const theme = {
  colors: {
    // Surfaces
    bg0: '#f6f7f9',
    bg1: '#ffffff',
    bg2: '#f8f9fb',
    bg3: '#eef0f3',
    bgInset: '#f6f8fa',

    // Borders
    line1: '#eaecef',
    line2: '#d6dade',
    lineFocus: '#b6bcc4',

    // Text
    fg1: '#0f1419',
    fg2: '#3b424b',
    fg3: '#6b7280',
    fg4: '#9aa1ab',

    // Brand — teal
    brand: '#0d9488',
    brandHover: '#0b7c72',
    brandPress: '#0a655d',
    brandSoft: '#e0f5f1',
    brandLine: '#a8e0d2',
    brandTint: '#2dd4bf',
    brandInk: '#ffffff',

    // Semantic
    green: '#1a7f37',
    greenSoft: '#dcfce7',
    greenDim: '#116329',
    red: '#cf222e',
    redSoft: '#ffe1e3',
    redDim: '#a40e26',
    amber: '#9a6700',
    amberSoft: '#fff3cd',
    purple: '#8250df',
    purpleSoft: '#f1e9ff',
    cyan: '#0969da',
    cyanSoft: '#ddf4ff',
  },

  fonts: {
    sans: 'var(--font-inter), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    mono: 'var(--font-mono), "SF Mono", ui-monospace, Menlo, Consolas, monospace',
  },

  fontSizes: {
    xs: '11px',
    sm: '12px',
    base: '14px',
    md: '15px',
    lg: '17px',
    xl: '20px',
    '2xl': '24px',
    '3xl': '30px',
  },

  radii: {
    sm: '4px',
    md: '6px',
    lg: '8px',
    xl: '12px',
    pill: '999px',
  },

  shadows: {
    sm: '0 1px 0 rgba(15, 20, 25, 0.04)',
    md: '0 1px 3px rgba(15, 20, 25, 0.06), 0 1px 2px rgba(15, 20, 25, 0.04)',
    lg: '0 8px 24px rgba(15, 20, 25, 0.10), 0 2px 6px rgba(15, 20, 25, 0.05)',
    focus: '0 0 0 3px rgba(13, 148, 136, 0.28)',
  },

  transitions: {
    fast: '120ms cubic-bezier(0.2, 0.7, 0.2, 1)',
    base: '180ms cubic-bezier(0.2, 0.7, 0.2, 1)',
    slow: '320ms cubic-bezier(0.2, 0.7, 0.2, 1)',
  },

  bp: {
    mobile: '480px',
    tablet: '768px',
    desktop: '1024px',
  },
} as const;

export type Theme = typeof theme;
