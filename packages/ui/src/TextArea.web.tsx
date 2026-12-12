"use client";

import type { TextAreaProps } from "./types";

export function TextArea({ label, error, value, defaultValue, placeholder, onChangeText, rows = 4, maxLength, required, dir, className }: TextAreaProps) {
    return (
        <label className={`ink-field ${className ?? ""}`.trim()}>
            <span className="ink-label">{label}</span>
            <textarea
                className="ink-input ink-textarea ink-body"
                dir={dir}
                value={value}
                defaultValue={defaultValue}
                placeholder={placeholder}
                rows={rows}
                maxLength={maxLength}
                required={required}
                aria-invalid={error ? true : undefined}
                onChange={onChangeText ? (event) => onChangeText(event.target.value) : undefined}
            />
            {error ? (
                <span className="ink-body" style={{ color: "var(--ink-danger)", fontSize: "0.95rem" }}>
                    {error}
                </span>
            ) : null}
        </label>
    );
}
