import { useCallback, useMemo, useState } from "react";
import { View } from "react-native";
import { clearThemePrefsDirty, isProfileThemeOrigin, markThemePrefsDirty, type AccentId, type ThemeMode } from "@arbeitify/theme";
import { resolveThemeSlice, ThemeContext, type ThemePreview, type ThemeProviderProps } from "./theme-context";

export function ThemeProvider({ children }: ThemeProviderProps) {
    const [mode, setModeState] = useState<ThemeMode>("light");
    const [accent, setAccentState] = useState<AccentId>("orange");
    const [preview, setPreviewState] = useState<ThemePreview | null>(null);

    const noteOrigin = useCallback((origin: unknown, changed: boolean) => {
        if (isProfileThemeOrigin(origin)) {
            clearThemePrefsDirty();
            return;
        }
        if (changed) {
            markThemePrefsDirty();
        }
    }, []);

    const setMode = useCallback(
        (next: ThemeMode, origin?: unknown) => {
            setModeState((current) => {
                noteOrigin(origin, current !== next);
                return next;
            });
        },
        [noteOrigin],
    );

    const toggleMode = useCallback(
        (origin?: unknown) => {
            setModeState((current) => {
                noteOrigin(origin, true);
                return current === "light" ? "dark" : "light";
            });
        },
        [noteOrigin],
    );

    const setAccent = useCallback(
        (next: AccentId, origin?: unknown) => {
            setAccentState((current) => {
                noteOrigin(origin, current !== next);
                return next;
            });
        },
        [noteOrigin],
    );

    const setPreview = useCallback((next: ThemePreview | null) => {
        setPreviewState((current) => {
            if (current === next || (current && next && current.mode === next.mode && current.accent === next.accent)) return current;
            return next;
        });
    }, []);

    const effectiveMode = mode;
    const effectiveAccent = preview?.accent ?? accent;
    const slice = resolveThemeSlice(effectiveMode, effectiveAccent);

    const value = useMemo(
        () => ({
            mode: effectiveMode,
            accent: effectiveAccent,
            browseMode: mode,
            browseAccent: accent,
            preview,
            palette: slice.palette,
            shades: slice.shades,
            accentContrast: slice.accentContrast,
            setMode,
            toggleMode,
            setAccent,
            setPreview,
        }),
        [effectiveMode, effectiveAccent, mode, accent, preview, slice.palette, slice.shades, slice.accentContrast, setMode, toggleMode, setAccent, setPreview],
    );

    return (
        <ThemeContext.Provider value={value}>
            <View style={{ flex: 1, backgroundColor: slice.palette.paper }}>{children}</View>
        </ThemeContext.Provider>
    );
}

export { useInkTheme } from "./theme-context";
