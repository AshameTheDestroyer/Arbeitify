import { createContext, useContext, type ReactNode } from "react";
import { accents, accentContrastFor, modes, type AccentId, type AccentShades, type ModePalette, type ThemeMode } from "@arbeitify/theme";

export type ThemeOrigin = { x: number; y: number };

export type ThemePreview = {
    mode?: ThemeMode;
    accent: AccentId;
};

export type ThemeContextValue = {
    mode: ThemeMode;
    accent: AccentId;
    browseMode: ThemeMode;
    browseAccent: AccentId;
    preview: ThemePreview | null;
    palette: ModePalette;
    shades: AccentShades;
    accentContrast: string;
    setMode: (mode: ThemeMode, origin?: ThemeOrigin | unknown) => void;
    toggleMode: (origin?: ThemeOrigin | unknown) => void;
    setAccent: (accent: AccentId, origin?: ThemeOrigin | unknown) => void;
    setPreview: (preview: ThemePreview | null) => void;
};

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useInkTheme() {
    const ctx = useContext(ThemeContext);
    if (!ctx) {
        throw new Error("useInkTheme requires ThemeProvider");
    }
    return ctx;
}

export function resolveThemeSlice(mode: ThemeMode, accent: AccentId) {
    const shades = accents[accent];
    return {
        palette: modes[mode],
        shades,
        accentContrast: accentContrastFor(accent),
    };
}

export type ThemeProviderProps = {
    children: ReactNode;
};
