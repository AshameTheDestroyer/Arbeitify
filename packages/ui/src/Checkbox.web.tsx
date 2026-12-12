"use client";

import type { CheckboxProps } from "./types";

export function Checkbox({ label, checked, onChange }: CheckboxProps) {
    return (
        <button type="button" className="ink-checkbox" aria-pressed={checked} onClick={() => onChange(!checked)}>
            <span className="ink-check" data-checked={checked ? "true" : "false"} aria-hidden />
            <span>{label}</span>
        </button>
    );
}
