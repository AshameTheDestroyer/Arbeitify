"use client";

import { useId, useState } from "react";
import type { FileButtonProps } from "./types";

export function FileButton({
    label,
    accept,
    multiple,
    disabled,
    pending,
    onFiles,
    ariaLabel,
}: FileButtonProps) {
    const inputId = useId();
    const [names, setNames] = useState<string>("");

    return (
        <div className="ink-field">
            {label ? (
                <span className="ink-label" id={`${inputId}-label`}>
                    {label}
                </span>
            ) : null}
            <label
                className={["ink-btn", "ink-file-btn", pending || disabled ? "ink-btn-disabled" : ""].filter(Boolean).join(" ")}
                data-disabled={disabled || pending ? "true" : undefined}
                aria-labelledby={label ? `${inputId}-label` : undefined}
            >
                <span className="ink-btn-label">{pending ? "…" : label}</span>
                <input
                    id={inputId}
                    type="file"
                    accept={accept}
                    multiple={multiple}
                    disabled={disabled || pending}
                    aria-label={ariaLabel ?? label}
                    onChange={(event) => {
                        const list = event.target.files;
                        if (!list || list.length === 0) {
                            setNames("");
                            return;
                        }
                        setNames(Array.from(list).map((file) => file.name).join(", "));
                        onFiles(list);
                        event.target.value = "";
                    }}
                />
            </label>
            {names ? <p className="ink-file-name">{names}</p> : null}
        </div>
    );
}
