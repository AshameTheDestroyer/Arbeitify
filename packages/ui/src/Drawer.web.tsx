"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button } from "./Button";
import { CloseIcon } from "./close-icon";
import type { DrawerProps } from "./types";

export function Drawer({ open, title, onClose, side = "start", children }: DrawerProps) {
    const [mounted, setMounted] = useState(false);
    const panelRef = useRef<HTMLDivElement>(null);
    const titleId = useId();

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (!open) {
            return;
        }
        const previous = document.activeElement as HTMLElement | null;
        const overflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        panelRef.current?.focus();
        return () => {
            document.body.style.overflow = overflow;
            previous?.focus?.();
        };
    }, [open]);

    if (!mounted || !open) {
        return null;
    }

    function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
        if (event.key === "Escape") {
            event.stopPropagation();
            onClose();
        }
    }

    return createPortal(
        <div className="ink-drawer-root" data-side={side} onKeyDown={onKeyDown}>
            <div className="ink-drawer-scrim" onMouseDown={onClose} aria-hidden />
            <aside ref={panelRef} className="ink-drawer" role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
                <div className="ink-drawer-head">
                    <h2 id={titleId} className="ink-drawer-title">
                        {title}
                    </h2>
                    <Button variant="ghost" size="icon-sm" ariaLabel="Close" onPress={onClose}>
                        <CloseIcon />
                    </Button>
                </div>
                <div className="ink-drawer-body">{children as ReactNode}</div>
            </aside>
        </div>,
        document.body,
    );
}
