"use client";

import type { SwitchProps } from "./types";

export function Switch({ label, checked, onChange }: SwitchProps) {
    return (
        <button type="button" className="ink-switch" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}>
            <span className="ink-switch-track" data-checked={checked ? "true" : "false"} aria-hidden>
                <span className="ink-switch-thumb" />
            </span>
            <span>{label}</span>
        </button>
    );
}
