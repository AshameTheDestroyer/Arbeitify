"use client";

import type { Ref } from "react";
import type { ButtonProps } from "./types";

const VARIANT_CLASS = {
    primary: "ink-btn-primary",
    secondary: "",
    ghost: "ink-btn-ghost",
    solid: "ink-btn-solid",
    danger: "ink-btn-danger",
} as const;

const SIZE_CLASS = {
    md: "",
    sm: "ink-btn-sm",
    icon: "ink-btn-icon",
    "icon-sm": "ink-btn-icon-sm",
} as const;

export function Button({
    variant = "secondary",
    size = "md",
    active = false,
    loading = false,
    disabled,
    className = "",
    children,
    onPress,
    type = "button",
    ariaLabel,
    title,
    ariaExpanded,
    ariaPressed,
    ariaHasPopup,
    ariaControls,
    ariaCurrent,
    form,
    buttonRef,
}: ButtonProps) {
    const classes = ["ink-btn", VARIANT_CLASS[variant], SIZE_CLASS[size], className].filter(Boolean).join(" ");
    return (
        <button
            ref={buttonRef as Ref<HTMLButtonElement> | undefined}
            type={type}
            form={form}
            className={classes}
            data-loading={loading ? "true" : undefined}
            data-active={active ? "true" : undefined}
            aria-busy={loading || undefined}
            aria-label={ariaLabel}
            aria-expanded={ariaExpanded}
            aria-pressed={ariaPressed}
            aria-haspopup={ariaHasPopup}
            aria-controls={ariaControls}
            aria-current={ariaCurrent}
            title={title}
            disabled={disabled}
            onClick={loading || disabled ? undefined : (event) => onPress?.(event)}
        >
            <span className="ink-btn-label" data-hidden={loading ? "true" : undefined}>
                {children}
            </span>
            {loading ? (
                <span className="ink-btn-dots" aria-hidden>
                    <span />
                    <span />
                    <span />
                </span>
            ) : null}
        </button>
    );
}
