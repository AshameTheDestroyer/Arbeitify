"use client";

import type { CSSProperties, ReactNode } from "react";
import type { MixedInlineProps } from "./types";

export function MixedInline({ children, className = "", style }: MixedInlineProps) {
    return (
        <span className={`ink-bidi ${className}`.trim()} dir="auto" style={style as CSSProperties | undefined}>
            {children as ReactNode}
        </span>
    );
}
