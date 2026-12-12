"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { createPortal } from "react-dom";
import type { PopoverProps } from "./types";

type Placement = { top: number; left: number; maxHeight: number };

const VIEWPORT_MARGIN = 8;
const ANCHOR_GAP = 6;

function computePlacement(anchor: HTMLElement, panel: HTMLElement, align: "start" | "end", matchWidth: boolean): Placement {
    const anchorRect = anchor.getBoundingClientRect();
    if (matchWidth) {
        panel.style.minWidth = `${anchorRect.width}px`;
    }
    const panelWidth = panel.offsetWidth;
    const panelHeight = panel.offsetHeight;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    const rawLeft = align === "end" ? anchorRect.right - panelWidth : anchorRect.left;
    const left = Math.min(Math.max(rawLeft, VIEWPORT_MARGIN), Math.max(VIEWPORT_MARGIN, viewportWidth - panelWidth - VIEWPORT_MARGIN));

    const spaceBelow = viewportHeight - anchorRect.bottom - ANCHOR_GAP - VIEWPORT_MARGIN;
    const spaceAbove = anchorRect.top - ANCHOR_GAP - VIEWPORT_MARGIN;
    const placeAbove = panelHeight > spaceBelow && spaceAbove > spaceBelow;

    if (placeAbove) {
        const maxHeight = Math.max(spaceAbove, 120);
        const height = Math.min(panelHeight, maxHeight);
        return { top: anchorRect.top - ANCHOR_GAP - height, left, maxHeight };
    }

    return { top: anchorRect.bottom + ANCHOR_GAP, left, maxHeight: Math.max(spaceBelow, 120) };
}

export function Popover({ label, trigger, children, align = "start", width, onOpenChange, role = "dialog", matchWidth = false }: PopoverProps) {
    const [open, setOpen] = useState(false);
    const [placement, setPlacement] = useState<Placement | null>(null);
    const triggerRef = useRef<HTMLButtonElement | null>(null);
    const panelRef = useRef<HTMLDivElement | null>(null);
    const panelId = useId();

    const setOpenState = useCallback(
        (next: boolean) => {
            if (!next && panelRef.current?.contains(document.activeElement)) {
                triggerRef.current?.focus();
            }
            setOpen(next);
            if (!next) {
                setPlacement(null);
            }
            onOpenChange?.(next);
        },
        [onOpenChange],
    );

    const close = useCallback(() => setOpenState(false), [setOpenState]);
    const toggle = useCallback(() => setOpenState(!open), [open, setOpenState]);

    const reposition = useCallback(() => {
        const anchor = triggerRef.current;
        const panel = panelRef.current;
        if (!anchor || !panel) {
            return;
        }
        const next = computePlacement(anchor, panel, align, matchWidth);
        setPlacement((previous) => (previous && previous.top === next.top && previous.left === next.left && previous.maxHeight === next.maxHeight ? previous : next));
    }, [align, matchWidth]);

    useLayoutEffect(() => {
        if (open) {
            reposition();
        }
    }, [open, reposition, children]);

    useEffect(() => {
        if (!open) {
            return;
        }

        const onPointerDown = (event: PointerEvent) => {
            const target = event.target as Node;
            if (panelRef.current?.contains(target) || triggerRef.current?.contains(target)) {
                return;
            }
            close();
        };
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                event.stopPropagation();
                close();
                triggerRef.current?.focus();
            }
        };
        const onViewportChange = () => reposition();

        document.addEventListener("pointerdown", onPointerDown, true);
        document.addEventListener("keydown", onKeyDown);
        window.addEventListener("resize", onViewportChange);
        window.addEventListener("scroll", onViewportChange, true);

        const observer = typeof ResizeObserver === "undefined" || !panelRef.current ? null : new ResizeObserver(onViewportChange);
        if (observer && panelRef.current) {
            observer.observe(panelRef.current);
        }

        return () => {
            document.removeEventListener("pointerdown", onPointerDown, true);
            document.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("resize", onViewportChange);
            window.removeEventListener("scroll", onViewportChange, true);
            observer?.disconnect();
        };
    }, [open, close, reposition]);

    const onPanelKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") {
            return;
        }
        const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[role^="menuitem"]:not(:disabled), [role="option"]:not([aria-disabled="true"])'));
        if (items.length === 0) {
            return;
        }
        event.preventDefault();
        const current = items.indexOf(document.activeElement as HTMLElement);
        const step = event.key === "ArrowDown" ? 1 : -1;
        const next = items[(current + step + items.length) % items.length];
        next?.focus();
    };

    const panelStyle: CSSProperties = {
        top: placement?.top ?? 0,
        left: placement?.left ?? 0,
        maxHeight: placement?.maxHeight,
        width,
        visibility: placement ? "visible" : "hidden",
    };

    return (
        <>
            {trigger({ ref: triggerRef, open, toggle, panelId })}
            {open && typeof document !== "undefined"
                ? createPortal(
                      <div ref={panelRef} id={panelId} role={role} aria-label={label} className="ink-popover" style={panelStyle} onKeyDown={onPanelKeyDown}>
                          {typeof children === "function" ? children({ close }) : children}
                      </div>,
                      document.body,
                  )
                : null}
        </>
    );
}
