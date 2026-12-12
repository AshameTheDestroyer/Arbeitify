export type ThemeMode = "light" | "dark";

export type AccentId = "red" | "scarlet" | "orange" | "amber" | "yellow" | "lime" | "green" | "teal" | "cyan" | "azure" | "blue" | "indigo" | "violet" | "magenta";

export type AccentShades = {
    light: string;
    main: string;
    dark: string;
};

export const accents: Record<AccentId, AccentShades> = {
    red: { light: "#EF9A9A", main: "#E53935", dark: "#B71C1C" },
    scarlet: { light: "#FFAB91", main: "#F4511E", dark: "#BF360C" },
    orange: { light: "#FFCC80", main: "#FB8C00", dark: "#E65100" },
    amber: { light: "#FFE082", main: "#F9A825", dark: "#F57F17" },
    yellow: { light: "#FFF59D", main: "#FDD835", dark: "#F9A825" },
    lime: { light: "#E6EE9C", main: "#C0CA33", dark: "#9E9D24" },
    green: { light: "#A5D6A7", main: "#43A047", dark: "#2E7D32" },
    teal: { light: "#80CBC4", main: "#00897B", dark: "#00695C" },
    cyan: { light: "#80DEEA", main: "#00ACC1", dark: "#00838F" },
    azure: { light: "#81D4FA", main: "#039BE5", dark: "#0277BD" },
    blue: { light: "#90CAF9", main: "#1E88E5", dark: "#1565C0" },
    indigo: { light: "#9FA8DA", main: "#3949AB", dark: "#283593" },
    violet: { light: "#CE93D8", main: "#8E24AA", dark: "#6A1B9A" },
    magenta: { light: "#F48FB1", main: "#D81B60", dark: "#AD1457" },
};

export const lightOnAccent: AccentId[] = ["amber", "yellow", "lime", "cyan", "orange"];

export const accentInk = "#17140F";
export const accentWhite = "#FFFFFF";

export function accentContrastFor(accent: AccentId): string {
    return lightOnAccent.includes(accent) ? accentInk : accentWhite;
}

export const modes = {
    light: {
        paper: "#F4EBD8",
        field: "#FFF8EB",
        ink: "#17140F",
        line: "#17140F",
        muted: "#5A5044",
        danger: "#8B1E1E",
        inverse: "#F4EBD8",
        shadow: "#17140F",
    },
    dark: {
        paper: "#14110E",
        field: "#1E1A15",
        ink: "#E4DAC8",
        line: "#2C2822",
        muted: "#9C8E7A",
        danger: "#E88A8A",
        inverse: "#14110E",
        shadow: "#17140F",
    },
} as const;

export type ModePalette = (typeof modes)[ThemeMode];

export const space = {
    0: "0",
    1: "0.25rem",
    2: "0.5rem",
    3: "0.75rem",
    4: "1rem",
    5: "1.5rem",
    6: "2rem",
    7: "2.5rem",
    8: "3.5rem",
    9: "5rem",
    10: "7rem",
} as const;

export const radius = {
    none: "0",
    sm: "6px",
    md: "8px",
    lg: "12px",
    xl: "18px",
} as const;

export const stroke = {
    hair: "1px",
    thick: "3px",
} as const;

export const shadow = {
    hard: "4px 4px 0 var(--ink-shadow)",
    hardSm: "3px 3px 0 var(--ink-shadow)",
    hardLg: "6px 6px 0 var(--ink-shadow)",
    hardPressed: "1px 1px 0 var(--ink-shadow)",
} as const;

export const measure = {
    narrow: "28rem",
    prose: "36rem",
    wide: "42rem",
    page: "60rem",
    pageWide: "72rem",
} as const;

export const typeRoles = {
    display: { size: "clamp(2.4rem, 5vw, 3.5rem)", weight: 800, lineHeight: 0.95 },
    title: { size: "1.75rem", weight: 800, lineHeight: 1.15 },
    body: { size: "1.05rem", weight: 400, lineHeight: 1.55 },
    label: { size: "0.75rem", weight: 700, lineHeight: 1.3, tracking: "0.14em" },
    mono: { size: "0.8rem", weight: 500, lineHeight: 1.4 },
} as const;

export const fontFaces = {
    display: "Bricolage Grotesque",
    body: "Literata",
    displayArabic: "IBM Plex Sans Arabic",
    bodyArabic: "Noto Naskh Arabic",
} as const;

export const themeStorageKey = "arbeitify-ink-theme";
export const accentStorageKey = "arbeitify-ink-accent";
export const themePrefsDirtyKey = "arbeitify-ink-theme-prefs-dirty";
export const PROFILE_THEME_ORIGIN = "profile";
