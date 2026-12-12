"use client";

import { Button } from "@arbeitify/ui";
import type { LucideIcon } from "lucide-react";

export function IconButton({
    icon: Icon,
    label,
    onPress,
    variant = "ghost",
    size = "icon-sm",
    danger,
    disabled,
    pressed,
}: {
    icon: LucideIcon;
    label: string;
    onPress?: () => void;
    variant?: "ghost" | "secondary" | "danger" | "primary";
    size?: "icon" | "icon-sm";
    danger?: boolean;
    disabled?: boolean;
    pressed?: boolean;
}) {
    return (
        <Button
            type="button"
            variant={danger ? "danger" : variant}
            size={size}
            ariaLabel={label}
            title={label}
            disabled={disabled}
            ariaPressed={pressed}
            active={pressed}
            onPress={onPress}
        >
            <Icon size={size === "icon" ? 18 : 15} strokeWidth={2.5} aria-hidden />
        </Button>
    );
}
