"use client";

import { useState } from "react";
import { Button } from "./Button";
import { EyeIcon, EyeOffIcon } from "./password-icons";
import type { PasswordFieldProps } from "./types";

export function PasswordField({
    label,
    error,
    value,
    defaultValue,
    placeholder,
    onChangeText,
    autoCapitalize,
    autoComplete = "current-password",
    required,
    minLength,
    className = "",
    defaultVisible = false,
    showLabel = "Show password",
    hideLabel = "Hide password",
}: PasswordFieldProps) {
    const [visible, setVisible] = useState(defaultVisible);

    return (
        <div className={`ink-field ${className}`.trim()}>
            <span className="ink-label">{label}</span>
            <div className="ink-password" data-invalid={error ? "true" : undefined}>
                <input
                    className="ink-password-input ink-body"
                    type={visible ? "text" : "password"}
                    value={value}
                    defaultValue={defaultValue}
                    placeholder={placeholder}
                    autoComplete={autoComplete}
                    autoCapitalize={autoCapitalize}
                    required={required}
                    minLength={minLength}
                    aria-invalid={error ? true : undefined}
                    aria-label={label}
                    onChange={onChangeText ? (event) => onChangeText(event.target.value) : undefined}
                />
                <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className="ink-password-toggle"
                    ariaLabel={visible ? hideLabel : showLabel}
                    title={visible ? hideLabel : showLabel}
                    ariaPressed={visible}
                    onPress={() => setVisible((current) => !current)}
                >
                    {visible ? <EyeOffIcon /> : <EyeIcon />}
                </Button>
            </div>
            {error ? (
                <span className="ink-body" style={{ color: "var(--ink-danger)", fontSize: "0.95rem" }}>
                    {error}
                </span>
            ) : null}
        </div>
    );
}
