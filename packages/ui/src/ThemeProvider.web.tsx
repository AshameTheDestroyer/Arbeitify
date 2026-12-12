"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { accents, accentStorageKey, accentContrastFor, clearThemePrefsDirty, isProfileThemeOrigin, markThemePrefsDirty, type AccentId, type ThemeMode, themeStorageKey } from "@arbeitify/theme";
import { resolveThemeSlice, ThemeContext, type ThemePreview, type ThemeProviderProps } from "./theme-context";

type ThemeOrigin = { x: number; y: number };

function readStoredMode(): ThemeMode {
    if (typeof window === "undefined") return "light";
    const stored = window.localStorage.getItem(themeStorageKey);
    if (stored === "light" || stored === "dark") return stored;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function readStoredAccent(): AccentId {
    if (typeof window === "undefined") return "teal";
    const stored = window.localStorage.getItem(accentStorageKey);
    if (stored && stored in accents) return stored as AccentId;
    return "teal";
}

function applyDomTheme(mode: ThemeMode, accent: AccentId) {
    const root = document.documentElement;
    const shades = accents[accent];
    root.dataset.theme = mode;
    root.style.setProperty("--ink-accent", shades.main);
    root.style.setProperty("--ink-accent-light", shades.light);
    root.style.setProperty("--ink-accent-dark", shades.dark);
    root.style.setProperty("--ink-accent-contrast", accentContrastFor(accent));
}

function themeRadius(x: number, y: number) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const corners = [Math.hypot(x, y), Math.hypot(w - x, y), Math.hypot(x, h - y), Math.hypot(w - x, h - y)];
    return Math.ceil(Math.max(...corners));
}

function originFromEvent(event?: unknown): ThemeOrigin {
    if (event && typeof event === "object" && "clientX" in event && "clientY" in event) {
        const point = event as { clientX: number; clientY: number };
        return { x: point.clientX, y: point.clientY };
    }
    if (event && typeof event === "object" && "x" in event && "y" in event) {
        return event as ThemeOrigin;
    }
    return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
}

function runCircleTransition(apply: () => void, origin: ThemeOrigin, direction: "expand" | "contract" | "accent") {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches || typeof document.startViewTransition !== "function";

    if (reduced) {
        apply();
        return null;
    }

    const root = document.documentElement;
    root.style.setProperty("--theme-x", `${origin.x}px`);
    root.style.setProperty("--theme-y", `${origin.y}px`);
    root.style.setProperty("--theme-r", `${themeRadius(origin.x, origin.y)}px`);
    root.dataset.themeTransition = direction;

    return document.startViewTransition(apply);
}

export function ThemeProvider({ children }: ThemeProviderProps) {
    const [mode, setModeState] = useState<ThemeMode>("light");
    const [accent, setAccentState] = useState<AccentId>("teal");
    const [preview, setPreviewState] = useState<ThemePreview | null>(null);
    const accentRef = useRef(accent);
    const modeRef = useRef(mode);
    const previewRef = useRef<ThemePreview | null>(null);
    const transitioning = useRef(false);

    useEffect(() => {
        accentRef.current = accent;
    }, [accent]);

    useEffect(() => {
        modeRef.current = mode;
    }, [mode]);

    useEffect(() => {
        const nextMode = readStoredMode();
        const nextAccent = readStoredAccent();
        setModeState(nextMode);
        setAccentState(nextAccent);
        modeRef.current = nextMode;
        accentRef.current = nextAccent;
        applyDomTheme(nextMode, nextAccent);
    }, []);

    const finishTransition = useCallback((transition: ReturnType<typeof document.startViewTransition> | null) => {
        if (!transition) {
            transitioning.current = false;
            return;
        }
        transition.finished.finally(() => {
            delete document.documentElement.dataset.themeTransition;
            transitioning.current = false;
        });
    }, []);

    const setMode = useCallback(
        (next: ThemeMode, origin?: unknown) => {
            if (next === modeRef.current || transitioning.current) return;

            const fromProfile = isProfileThemeOrigin(origin);
            const accentForApply = accentRef.current;
            modeRef.current = next;
            window.localStorage.setItem(themeStorageKey, next);
            const apply = () => {
                setModeState(next);
                if (!previewRef.current) {
                    applyDomTheme(next, accentForApply);
                }
                if (fromProfile) {
                    clearThemePrefsDirty(window.localStorage);
                } else {
                    markThemePrefsDirty(window.localStorage);
                }
            };

            if (previewRef.current) {
                apply();
                return;
            }
            transitioning.current = true;
            const transition = runCircleTransition(apply, originFromEvent(origin), next === "dark" ? "expand" : "contract");
            finishTransition(transition);
        },
        [finishTransition],
    );

    const toggleMode = useCallback(
        (origin?: unknown) => {
            setMode(modeRef.current === "light" ? "dark" : "light", originFromEvent(origin));
        },
        [setMode],
    );

    const setAccent = useCallback(
        (next: AccentId, origin?: unknown) => {
            if (next === accentRef.current) return;

            const fromProfile = isProfileThemeOrigin(origin);
            accentRef.current = next;
            window.localStorage.setItem(accentStorageKey, next);
            const modeForApply = modeRef.current;
            const apply = () => {
                setAccentState(next);
                if (!previewRef.current) {
                    applyDomTheme(modeForApply, next);
                }
                if (fromProfile) {
                    clearThemePrefsDirty(window.localStorage);
                } else {
                    markThemePrefsDirty(window.localStorage);
                }
            };

            if (previewRef.current || transitioning.current || fromProfile) {
                apply();
                return;
            }
            transitioning.current = true;
            const transition = runCircleTransition(apply, originFromEvent(origin), "accent");
            finishTransition(transition);
        },
        [finishTransition],
    );

    const setPreview = useCallback(
        (next: ThemePreview | null) => {
            const beforeMode = previewRef.current?.mode ?? modeRef.current;
            const beforeAccent = previewRef.current?.accent ?? accentRef.current;
            const current = previewRef.current;
            if (current === next || (current && next && current.mode === next.mode && current.accent === next.accent)) return;
            previewRef.current = next;
            setPreviewState(next);
            const targetMode = next?.mode ?? modeRef.current;
            const targetAccent = next?.accent ?? accentRef.current;
            if (targetMode === beforeMode && targetAccent === beforeAccent) return;
            const apply = () => applyDomTheme(targetMode, targetAccent);
            if (transitioning.current) {
                apply();
                return;
            }
            transitioning.current = true;
            const direction = targetMode === beforeMode ? "accent" : targetMode === "dark" ? "expand" : "contract";
            finishTransition(runCircleTransition(apply, originFromEvent(), direction));
        },
        [finishTransition],
    );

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
            <div className="ink-shell">{children}</div>
        </ThemeContext.Provider>
    );
}

export { useInkTheme } from "./theme-context";
