"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button } from "./Button";
import { CloseIcon } from "./close-icon";
import type { ModalProps } from "./types";

export function Modal({
    open,
    title,
    description,
    onClose,
    children,
    footer,
    size = "md",
    pending = false,
}: ModalProps) {
    const [mounted, setMounted] = useState(false);
    const panelRef = useRef<HTMLDivElement>(null);
    const titleId = useId();
    const descriptionId = useId();

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (!open) return;
        const previous = document.activeElement as HTMLElement | null;
        const overflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        panelRef.current?.focus();
        return () => {
            document.body.style.overflow = overflow;
            previous?.focus?.();
        };
    }, [open]);

    if (!mounted || !open) return null;

    function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
        if (event.key === "Escape" && !pending) {
            event.stopPropagation();
            onClose();
        }
    }

    return createPortal(
        <div className="ink-modal-root" onKeyDown={onKeyDown}>
            <div className="ink-modal-scrim" onMouseDown={pending ? undefined : onClose} aria-hidden />
            <div
                ref={panelRef}
                className="ink-modal"
                data-size={size}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                aria-describedby={description ? descriptionId : undefined}
                tabIndex={-1}
            >
                <div className="ink-modal-head">
                    <div className="ink-modal-heading">
                        <h2 id={titleId} className="ink-modal-title">
                            {title}
                        </h2>
                        {description ? (
                            <p id={descriptionId} className="ink-modal-description">
                                {description}
                            </p>
                        ) : null}
                    </div>
                    <Button variant="ghost" size="icon-sm" ariaLabel="Close" disabled={pending} onPress={onClose}>
                        <CloseIcon />
                    </Button>
                </div>
                <div className="ink-modal-body">{children as ReactNode}</div>
                {footer ? <div className="ink-modal-footer">{footer}</div> : null}
            </div>
        </div>,
        document.body,
    );
}
