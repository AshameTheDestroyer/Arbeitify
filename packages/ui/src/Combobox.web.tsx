"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Popover } from "./Popover";
import type { ComboboxOption, ComboboxProps } from "./types";

function ChevronIcon() {
    return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="square" aria-hidden focusable="false">
            <path d="M6 9l6 6 6-6" />
        </svg>
    );
}

function CheckIcon() {
    return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="square" aria-hidden focusable="false">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
    );
}

type PanelProps<T extends string | number> = {
    options: ComboboxOption<T>[];
    value: T | null;
    searchable: boolean;
    searchPlaceholder: string;
    emptyMessage: string;
    listId: string;
    onSelect: (value: T) => void;
};

function ComboboxPanel<T extends string | number>({ options, value, searchable, searchPlaceholder, emptyMessage, listId, onSelect }: PanelProps<T>) {
    const [query, setQuery] = useState("");
    const searchRef = useRef<HTMLInputElement | null>(null);
    const listRef = useRef<HTMLDivElement | null>(null);

    const visible = useMemo(() => {
        const needle = query.trim().toLowerCase();
        if (!needle) {
            return options;
        }
        return options.filter((option) => option.label.toLowerCase().includes(needle) || option.description?.toLowerCase().includes(needle));
    }, [options, query]);

    useEffect(() => {
        if (searchable) {
            searchRef.current?.focus();
            return;
        }
        const target = listRef.current?.querySelector<HTMLElement>('[aria-selected="true"]') ?? listRef.current?.querySelector<HTMLElement>('[role="option"]');
        target?.focus();
    }, [searchable]);

    function onSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
        if (event.key === "ArrowDown") {
            event.preventDefault();
            listRef.current?.querySelector<HTMLElement>('[role="option"]')?.focus();
        }
        if (event.key === "Enter" && visible[0] && !visible[0].disabled) {
            event.preventDefault();
            onSelect(visible[0].value);
        }
    }

    function onListKeyDown(event: KeyboardEvent<HTMLDivElement>) {
        if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) {
            return;
        }
        const typed = event.key.toLowerCase();
        const match = Array.from(listRef.current?.querySelectorAll<HTMLElement>('[role="option"]') ?? []).find((element) => element.textContent?.trim().toLowerCase().startsWith(typed));
        match?.focus();
    }

    return (
        <div className="ink-combobox-panel">
            {searchable ? (
                <input
                    ref={searchRef}
                    className="ink-input ink-body ink-combobox-search"
                    type="text"
                    value={query}
                    placeholder={searchPlaceholder}
                    aria-label={searchPlaceholder}
                    aria-controls={listId}
                    onChange={(event) => setQuery(event.target.value)}
                    onKeyDown={onSearchKeyDown}
                />
            ) : null}
            <div ref={listRef} id={listId} role="listbox" className="ink-combobox-list" onKeyDown={onListKeyDown}>
                {visible.length === 0 ? <p className="ink-combobox-empty ink-body">{emptyMessage}</p> : null}
                {visible.map((option) => {
                    const selected = option.value === value;
                    return (
                        <button
                            key={String(option.value)}
                            type="button"
                            role="option"
                            className="ink-combobox-option"
                            aria-selected={selected}
                            aria-disabled={option.disabled || undefined}
                            disabled={option.disabled}
                            data-selected={selected ? "true" : undefined}
                            onClick={() => onSelect(option.value)}
                        >
                            <span className="ink-combobox-option-main">
                                {option.swatch ? <span className="ink-swatch" style={{ background: option.swatch }} aria-hidden /> : null}
                                <span className="ink-combobox-option-text">
                                    <span>{option.label}</span>
                                    {option.description ? <span className="ink-combobox-option-desc">{option.description}</span> : null}
                                </span>
                            </span>
                            {selected ? <CheckIcon /> : null}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

export function Combobox<T extends string | number = string>({
    options,
    value,
    onChange,
    label,
    ariaLabel,
    placeholder = "Select…",
    searchable = false,
    searchPlaceholder = "Search…",
    emptyMessage = "No matches",
    disabled,
    size = "md",
    align = "start",
    inline = false,
}: ComboboxProps<T>) {
    const listId = useId();
    const selected = options.find((option) => option.value === value) ?? null;

    const control = (
        <Popover
            label={label ?? ariaLabel ?? placeholder}
            align={align}
            matchWidth
            trigger={({ ref, open, toggle, panelId }) => (
                <button
                    ref={ref}
                    type="button"
                    role="combobox"
                    className="ink-combobox"
                    data-size={size}
                    data-placeholder={selected ? undefined : "true"}
                    aria-label={ariaLabel ?? label}
                    aria-haspopup="listbox"
                    aria-expanded={open}
                    aria-controls={open ? panelId : undefined}
                    disabled={disabled}
                    onClick={toggle}
                    onKeyDown={(event) => {
                        if ((event.key === "ArrowDown" || event.key === "ArrowUp") && !open) {
                            event.preventDefault();
                            toggle();
                        }
                    }}
                >
                    <span className="ink-combobox-value">
                        {selected?.swatch ? <span className="ink-swatch" style={{ background: selected.swatch }} aria-hidden /> : null}
                        <span>{selected?.label ?? placeholder}</span>
                    </span>
                    <ChevronIcon />
                </button>
            )}
        >
            {({ close }) => (
                <ComboboxPanel
                    options={options}
                    value={value}
                    searchable={searchable}
                    searchPlaceholder={searchPlaceholder}
                    emptyMessage={emptyMessage}
                    listId={listId}
                    onSelect={(next) => {
                        onChange(next);
                        close();
                    }}
                />
            )}
        </Popover>
    );

    if (inline || !label) {
        return control;
    }

    return (
        <div className="ink-field">
            <span className="ink-label">{label}</span>
            {control}
        </div>
    );
}
