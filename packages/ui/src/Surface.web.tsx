"use client";

import type { CSSProperties, ReactNode } from "react";
import type { SurfaceProps } from "./types";

export function Surface({ children, style, className = "" }: SurfaceProps) {
    return (
        <div className={`ink-surface ${className}`.trim()} style={{ padding: "var(--ink-space-5)", ...(style as CSSProperties | undefined) }}>
            {children as ReactNode}
        </div>
    );
}
