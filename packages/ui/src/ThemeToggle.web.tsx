"use client";

import type { MouseEvent } from "react";
import { useEffect, useState } from "react";
import { useInkTheme } from "./theme-context";

function SunIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
            <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2.5" />
            <path
                d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.05 5.05l1.8 1.8M17.15 17.15l1.8 1.8M17.15 6.85l1.8-1.8M5.05 18.95l1.8-1.8"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="square"
            />
        </svg>
    );
}

function MoonIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M20 13.5A8.5 8.5 0 1 1 10.5 4 6.8 6.8 0 0 0 20 13.5Z" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
        </svg>
    );
}

export function ThemeToggle() {
    const { browseMode: mode, toggleMode } = useInkTheme();
    const [ready, setReady] = useState(false);
    useEffect(() => {
        setReady(true);
    }, []);
    const nextIsDark = mode === "light";

    if (!ready) {
        return <button type="button" className="ink-theme-toggle" aria-label="Toggle theme" disabled />;
    }

    return (
        <button
            type="button"
            className="ink-theme-toggle"
            aria-label={nextIsDark ? "Switch to dark mode" : "Switch to light mode"}
            title={nextIsDark ? "Dark mode" : "Light mode"}
            onClick={(event: MouseEvent<HTMLButtonElement>) => toggleMode(event)}
        >
            {nextIsDark ? <MoonIcon /> : <SunIcon />}
        </button>
    );
}
