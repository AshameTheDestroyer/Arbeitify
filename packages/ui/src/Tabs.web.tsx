"use client";

import type { TabsProps } from "./types";

export function Tabs({ items, value, onChange, ariaLabel }: TabsProps) {
    return (
        <div className="ink-tabs" role="tablist" aria-label={ariaLabel}>
            {items.map((item) => {
                const selected = item.id === value;
                return (
                    <button
                        key={item.id}
                        type="button"
                        role="tab"
                        className="ink-tab"
                        id={`ink-tab-${item.id}`}
                        aria-selected={selected}
                        aria-controls={`ink-tab-panel-${item.id}`}
                        data-active={selected ? "true" : undefined}
                        disabled={item.disabled}
                        onClick={() => onChange(item.id)}
                    >
                        {item.label}
                    </button>
                );
            })}
        </div>
    );
}
