// Gerado por scripts/build-ui.mjs a partir de tokens/brand.json. Não edite à mão.

export const PRODUCT_THEMES = {
  "marketing": {
    "id": "marketing",
    "name": "WavUps Marketing",
    "shortName": "Marketing",
    "color": "#FD00E0",
    "ink": "#B3008F",
    "hover": "#8F0072",
    "light": "#FF6BEF",
    "logoGradient": [
      "#FF6BEF",
      "#FD00E0",
      "#B3008F"
    ],
    "paper": "#FFF7FD",
    "mist": "#FFEEFB",
    "strong": "#FFE4FB"
  },
  "crm": {
    "id": "crm",
    "name": "WavUps CRM",
    "shortName": "CRM",
    "color": "#8B5CF6",
    "ink": "#6D28D9",
    "hover": "#5B21B6",
    "light": "#C4B5FD",
    "logoGradient": [
      "#C4B5FD",
      "#8B5CF6",
      "#6D28D9"
    ],
    "paper": "#F7F4FF",
    "mist": "#EEE8FE",
    "strong": "#EDE9FE"
  },
  "mail": {
    "id": "mail",
    "name": "WavUps Mail",
    "shortName": "Mail",
    "color": "#3B82F6",
    "ink": "#1D4ED8",
    "hover": "#1E40AF",
    "light": "#7CB4FF",
    "logoGradient": [
      "#7CB4FF",
      "#3B82F6",
      "#1D4ED8"
    ],
    "paper": "#F4F7FD",
    "mist": "#E9EFFB",
    "strong": "#E1EAFC"
  },
  "finance": {
    "id": "finance",
    "name": "WavUps Finance",
    "shortName": "Finance",
    "color": "#06B6D4",
    "ink": "#0E7490",
    "hover": "#155E75",
    "light": "#67E8F9",
    "logoGradient": [
      "#67E8F9",
      "#06B6D4",
      "#0E7490"
    ],
    "paper": "#F0FBFD",
    "mist": "#DFF6FA",
    "strong": "#CFFAFE"
  },
  "echo": {
    "id": "echo",
    "name": "WavUps Echo",
    "shortName": "Echo",
    "color": "#FF6B35",
    "ink": "#C2410C",
    "hover": "#C2410C",
    "light": "#FFA47A",
    "logoGradient": [
      "#FFA47A",
      "#FF6B35",
      "#C2410C"
    ],
    "paper": "#FFF6F1",
    "mist": "#FFE9DD",
    "strong": "#FFDCC8"
  },
  "coworking": {
    "id": "coworking",
    "name": "WavUps Coworking",
    "shortName": "Coworking",
    "color": "#10B981",
    "ink": "#047857",
    "hover": "#065F46",
    "light": "#6EE7B7",
    "logoGradient": [
      "#6EE7B7",
      "#10B981",
      "#047857"
    ],
    "paper": "#EFFAF5",
    "mist": "#DDF5EA",
    "strong": "#D1FAE5"
  },
  "beauty": {
    "id": "beauty",
    "name": "WavUps Beauty",
    "shortName": "Beauty",
    "color": "#EC4899",
    "ink": "#BE185D",
    "hover": "#9D174D",
    "light": "#F9A8D4",
    "logoGradient": [
      "#F9A8D4",
      "#EC4899",
      "#BE185D"
    ],
    "paper": "#FDF4F8",
    "mist": "#FCE7F3",
    "strong": "#FBCFE8"
  },
  "partners": {
    "id": "partners",
    "name": "WavUps Partners",
    "shortName": "Partners",
    "color": "#3A4163",
    "ink": "#0B1026",
    "hover": "#060918",
    "light": "#FF6B35",
    "logoGradient": [
      "#FF6B35",
      "#FD00E0",
      "#8B5CF6",
      "#3B82F6",
      "#06B6D4"
    ],
    "paper": "#F3F2FC",
    "mist": "#EEF0FB",
    "strong": "#E0E3F4"
  }
} as const;

export type ProductId = keyof typeof PRODUCT_THEMES;
export type ProductTheme = (typeof PRODUCT_THEMES)[ProductId];

/** A marca WavUps e a WavUps AI: o degradê inteiro do logo. */
export const BRAND_GRADIENT = ["#FF6B35","#FD00E0","#8B5CF6","#3B82F6","#06B6D4"] as const;

/** O papel, as tintas e as linhas da carta náutica (estilo das plataformas). */
export const CHART = {
  "paper": "#F3F7FB",
  "surface": "#FFFFFF",
  "recessed": "#EAF0F6",
  "ink": "#0B1F3A",
  "inkSoft": "#2B3D57",
  "inkMuted": "#5A6B85",
  "placeholder": "#8593A8",
  "line": "rgba(11, 31, 58, 0.12)",
  "lineStrong": "rgba(11, 31, 58, 0.28)",
  "contour": "rgba(11, 31, 58, 0.08)"
} as const;

export const RADIUS = {
  "control": "8px",
  "card": "10px",
  "popover": "8px",
  "badge": "6px",
  "row": "4px",
  "button": "9999px"
} as const;

/** Estados do mar: zero pendências é mar calmo; até `swell.max` é marola; acima, mar agitado. */
export const SEA_STATES = {
  "calm": {
    "label": "Mar calmo",
    "max": 0,
    "ink": "#15803D",
    "tint": "#E7F6EC"
  },
  "swell": {
    "label": "Marola",
    "max": 8,
    "ink": "#9A3412",
    "tint": "#FFF1E7"
  },
  "rough": {
    "label": "Mar agitado",
    "ink": "#B91C1C",
    "tint": "#FEF2F2"
  }
} as const;

/** O corte em onda do símbolo (viewBox 100×100, traço 9, pontas redondas). Nunca altere. */
export const WAVE_CUT_PATH = 'M-5,50 Q20,30 45,50 T95,50 T145,50';

export const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';
export const EASE_SWELL = 'cubic-bezier(0.3, 0.7, 0.2, 1)';
