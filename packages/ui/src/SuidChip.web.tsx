"use client";

import { useState } from "react";
import { Button } from "./Button";
import type { SuidChipProps } from "./types";

export function SuidChip({ suid, editable = false, onEditSlug, copyLabel = "Copy", editLabel = "Edit slug" }: SuidChipProps) {
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState(suid.split(".")[0] ?? "");
    const [copied, setCopied] = useState(false);

    async function copy() {
        try {
            await navigator.clipboard.writeText(suid);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1200);
        } catch {
            return;
        }
    }

    if (editing && editable) {
        return (
            <form
                className="ink-suid-chip"
                onSubmit={(event) => {
                    event.preventDefault();
                    onEditSlug?.(draft);
                    setEditing(false);
                }}
            >
                <input className="ink-input ink-body ink-suid-input" value={draft} onChange={(event) => setDraft(event.target.value)} aria-label={editLabel} />
                <Button type="submit" size="sm" variant="primary">
                    Save
                </Button>
                <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onPress={() => {
                        setEditing(false);
                        setDraft(suid.split(".")[0] ?? "");
                    }}
                >
                    Cancel
                </Button>
            </form>
        );
    }

    return (
        <span className="ink-suid-chip">
            <code className="ink-suid-value" dir="ltr">
                {suid}
            </code>
            <Button size="sm" variant="ghost" onPress={() => void copy()}>
                {copied ? "Copied" : copyLabel}
            </Button>
            {editable ? (
                <Button size="sm" variant="ghost" onPress={() => setEditing(true)}>
                    {editLabel}
                </Button>
            ) : null}
        </span>
    );
}
