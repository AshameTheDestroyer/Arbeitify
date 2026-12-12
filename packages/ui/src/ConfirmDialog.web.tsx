"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { Button } from "./Button";
import type { ConfirmDialogProps } from "./types";

export function ConfirmDialog({ open, title, description, confirmLabel = "Confirm", cancelLabel = "Cancel", danger = false, pending = false, onConfirm, onCancel }: ConfirmDialogProps) {
    const [mounted, setMounted] = useState(false);
    const panelRef = useRef<HTMLDivElement>(null);
    const titleId = useId();
    const descriptionId = useId();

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
        if (event.key === "Escape" && !pending) {
            event.stopPropagation();
            onCancel();
        }
    }

    return createPortal(
        <div className="ink-modal-root" onKeyDown={onKeyDown}>
            <div className="ink-modal-scrim" onMouseDown={pending ? undefined : onCancel} aria-hidden />
            <div
                ref={panelRef}
                className="ink-modal"
                data-size="sm"
                role="alertdialog"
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
                </div>
                <div className="ink-modal-footer">
                    <Button variant="secondary" disabled={pending} onPress={onCancel}>
                        {cancelLabel}
                    </Button>
                    <Button variant={danger ? "danger" : "primary"} loading={pending} onPress={onConfirm}>
                        {confirmLabel}
                    </Button>
                </div>
            </div>
        </div>,
        document.body,
    );
}
