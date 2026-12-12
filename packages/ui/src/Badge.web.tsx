"use client";

import type { ReactNode } from "react";
import type { BadgeProps } from "./types";

export function Badge({ tone = "neutral", children }: BadgeProps) {
    return (
        <span className="ink-badge" data-tone={tone}>
            {children as ReactNode}
        </span>
    );
}
