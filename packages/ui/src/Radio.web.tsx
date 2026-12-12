"use client";

import type { RadioProps } from "./types";

export function Radio({ label, checked, onChange, name }: RadioProps) {
    return (
        <button type="button" className="ink-radio" role="radio" aria-checked={checked} data-name={name} onClick={onChange}>
            <span className="ink-radio-mark" data-checked={checked ? "true" : "false"} aria-hidden />
            <span>{label}</span>
        </button>
    );
}
