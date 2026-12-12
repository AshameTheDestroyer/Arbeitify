import { PROFILE_THEME_ORIGIN, themePrefsDirtyKey } from "./tokens.js";

export type ThemePrefsStorage = {
    getItem?: (key: string) => string | null;
    setItem?: (key: string, value: string) => void;
    removeItem?: (key: string) => void;
};

let memoryDirty = false;

export function readThemePrefsDirty(storage?: ThemePrefsStorage | null): boolean {
    if (memoryDirty) {
        return true;
    }
    if (!storage?.getItem) {
        return false;
    }
    return storage.getItem(themePrefsDirtyKey) === "1";
}

export function markThemePrefsDirty(storage?: ThemePrefsStorage | null): void {
    memoryDirty = true;
    storage?.setItem?.(themePrefsDirtyKey, "1");
}

export function clearThemePrefsDirty(storage?: ThemePrefsStorage | null): void {
    memoryDirty = false;
    storage?.removeItem?.(themePrefsDirtyKey);
}

export function isProfileThemeOrigin(origin: unknown): boolean {
    return origin === PROFILE_THEME_ORIGIN;
}
