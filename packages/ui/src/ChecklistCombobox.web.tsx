"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Popover } from "./Popover";
import type { ChecklistComboboxProps } from "./types";

function ChevronIcon() {
    return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="square" aria-hidden focusable="false">
            <path d="M6 9l6 6 6-6" />
        </svg>
    );
}

export function ChecklistCombobox<T extends string | number = string>({
    options,
    value,
    onChange,
    label,
    ariaLabel,
    placeholder = "Select…",
    searchPlaceholder = "Search…",
    emptyMessage = "No matches",
    disabled,
    pageSize = 20,
    hasMore: remoteHasMore,
    loadingMore,
    onLoadMore,
}: ChecklistComboboxProps<T>) {
    const listId = useId();
    const [query, setQuery] = useState("");
    const [visibleCount, setVisibleCount] = useState(pageSize);
    const searchRef = useRef<HTMLInputElement | null>(null);
    const selected = useMemo(() => new Set(value), [value]);

    const filtered = useMemo(() => {
        const needle = query.trim().toLowerCase();
        if (!needle) return options;
        return options.filter(
            (option) => option.label.toLowerCase().includes(needle) || option.description?.toLowerCase().includes(needle),
        );
    }, [options, query]);

    useEffect(() => {
        setVisibleCount(pageSize);
    }, [query, pageSize, options]);

    const visible = onLoadMore ? filtered : filtered.slice(0, visibleCount);
    const hasMore = onLoadMore ? Boolean(remoteHasMore) : visibleCount < filtered.length;
    const summary =
        value.length === 0
            ? placeholder
            : value.length <= 2
              ? options
                    .filter((option) => selected.has(option.value))
                    .map((option) => option.label)
                    .join(", ")
              : `${value.length} selected`;

    function toggle(next: T) {
        const set = new Set(value);
        if (set.has(next)) set.delete(next);
        else set.add(next);
        onChange([...set]);
    }

    const control = (
        <Popover
            label={label ?? ariaLabel ?? placeholder}
            matchWidth
            trigger={({ ref, open, toggle: toggleOpen, panelId }) => (
                <button
                    ref={ref}
                    type="button"
                    role="combobox"
                    className="ink-combobox"
                    data-placeholder={value.length ? undefined : "true"}
                    aria-label={ariaLabel ?? label}
                    aria-haspopup="listbox"
                    aria-expanded={open}
                    aria-controls={open ? panelId : undefined}
                    disabled={disabled}
                    onClick={toggleOpen}
                >
                    <span className="ink-combobox-value">
                        <span>{summary}</span>
                    </span>
                    <ChevronIcon />
                </button>
            )}
        >
            {() => (
                <div className="ink-combobox-panel">
                    <input
                        ref={searchRef}
                        className="ink-input ink-body ink-combobox-search"
                        type="search"
                        value={query}
                        placeholder={searchPlaceholder}
                        aria-label={searchPlaceholder}
                        aria-controls={listId}
                        onChange={(event) => setQuery(event.target.value)}
                        onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
                            if (event.key === "ArrowDown") {
                                event.preventDefault();
                                document.getElementById(listId)?.querySelector<HTMLElement>('button[role="option"]')?.focus();
                            }
                        }}
                    />
                    <div id={listId} role="listbox" aria-multiselectable="true" className="ink-combobox-list">
                        {visible.length === 0 ? <p className="ink-combobox-empty ink-body">{emptyMessage}</p> : null}
                        {visible.map((option) => {
                            const checked = selected.has(option.value);
                            return (
                                <button
                                    key={String(option.value)}
                                    type="button"
                                    role="option"
                                    className="ink-combobox-option"
                                    aria-selected={checked}
                                    data-selected={checked ? "true" : undefined}
                                    onClick={() => toggle(option.value)}
                                >
                                    <span className="ink-combobox-option-main">
                                        <span className="ink-check-glyph" aria-hidden>
                                            {checked ? "✓" : ""}
                                        </span>
                                        <span className="ink-combobox-option-text">
                                            <span>{option.label}</span>
                                            {option.description ? <span className="ink-combobox-option-desc">{option.description}</span> : null}
                                        </span>
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                    {hasMore ? (
                        <button
                            type="button"
                            className="ink-btn ink-btn-ghost ink-btn-sm"
                            disabled={Boolean(loadingMore)}
                            onClick={() => {
                                if (onLoadMore) onLoadMore();
                                else setVisibleCount((count) => count + pageSize);
                            }}
                        >
                            {loadingMore ? "…" : "Load more"}
                        </button>
                    ) : null}
                </div>
            )}
        </Popover>
    );

    if (!label) return control;
    return (
        <div className="ink-field">
            <span className="ink-label">{label}</span>
            {control}
        </div>
    );
}
