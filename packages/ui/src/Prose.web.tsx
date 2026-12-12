"use client";

import type { CSSProperties, ReactNode } from "react";
import type { ProseProps } from "./types";

export function Prose({ children, dir = "ltr", lang, className = "", style }: ProseProps) {
    return (
        <div className={`ink-prose ${dir === "rtl" ? "ink-prose-ar" : ""} ${className}`.trim()} dir={dir} lang={lang} style={style as CSSProperties | undefined}>
            {children as ReactNode}
        </div>
    );
}
