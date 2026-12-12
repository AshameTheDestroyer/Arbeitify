"use client";

import type { TextFieldProps } from "./types";

export function TextField({ label, error, value, defaultValue, placeholder, onChangeText, secureTextEntry, autoCapitalize, keyboardType, autoComplete, required, minLength, dir }: TextFieldProps) {
    const inputType = secureTextEntry ? "password" : keyboardType === "email-address" ? "email" : "text";

    return (
        <label className="ink-field">
            <span className="ink-label">{label}</span>
            <input
                className="ink-input ink-body"
                type={inputType}
                dir={dir}
                value={value}
                defaultValue={defaultValue}
                placeholder={placeholder}
                autoComplete={autoComplete}
                autoCapitalize={autoCapitalize}
                required={required}
                minLength={minLength}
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
