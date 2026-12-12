"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { CloseIcon } from "./close-icon";
import type { ToastApi, ToastItem, ToastTone } from "./types";

const ToastContext = createContext<ToastApi | null>(null);

function createId() {
    return `toast-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function ToastProvider({ children }: { children: ReactNode }) {
    const [items, setItems] = useState<ToastItem[]>([]);

    const dismiss = useCallback((id: string) => {
        setItems((current) => current.filter((item) => item.id !== id));
    }, []);

    const push = useCallback(
        (message: string, tone: ToastTone = "neutral") => {
            const id = createId();
            setItems((current) => [...current, { id, message, tone }]);
            window.setTimeout(() => dismiss(id), 4200);
        },
        [dismiss],
    );

    const api = useMemo(() => ({ push, dismiss }), [push, dismiss]);

    return (
        <ToastContext.Provider value={api}>
            {children}
            <div className="ink-toast-stack" aria-live="polite" aria-relevant="additions">
                {items.map((item) => (
                    <div key={item.id} className="ink-toast" data-tone={item.tone ?? "neutral"} role={item.tone === "danger" ? "alert" : "status"}>
                        <span>{item.message}</span>
                        <button type="button" className="ink-toast-dismiss" aria-label="Dismiss" onClick={() => dismiss(item.id)}>
                            <CloseIcon size={14} />
                        </button>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
}

export function useToast() {
    const api = useContext(ToastContext);
    if (!api) {
        throw new Error("useToast requires ToastProvider");
    }
    return api;
}
