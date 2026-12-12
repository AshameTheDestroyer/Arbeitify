"use client";

import { useRef, type ClipboardEvent, type KeyboardEvent } from "react";
import type { OtpInputProps } from "./types";

function normalizeChar(value: string): string {
    return value
        .replace(/[^A-Za-z0-9]/g, "")
        .slice(-1)
        .toUpperCase();
}

function normalizeCode(value: string, length: number): string {
    return value
        .replace(/[^A-Za-z0-9]/g, "")
        .toUpperCase()
        .slice(0, length);
}

export function OtpInput({ value, onChange, length = 6, label = "Code" }: OtpInputProps) {
    const refs = useRef<Array<HTMLInputElement | null>>([]);
    const chars = Array.from({ length }, (_, index) => value[index] ?? "");

    function setChar(index: number, char: string) {
        const next = chars.slice();
        next[index] = char;
        onChange(next.join("").slice(0, length));
    }

    function onKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
        if (event.key === "Backspace" && !chars[index] && index > 0) {
            refs.current[index - 1]?.focus();
        }
    }

    function onPaste(event: ClipboardEvent<HTMLInputElement>) {
        event.preventDefault();
        const pasted = normalizeCode(event.clipboardData.getData("text"), length);
        if (!pasted) {
            return;
        }
        onChange(pasted);
        refs.current[Math.min(pasted.length, length - 1)]?.focus();
    }

    return (
        <label className="ink-field ink-otp-field" dir="ltr">
            <span className="ink-label">{label}</span>
            <div className="ink-otp" dir="ltr">
                {chars.map((char, index) => (
                    <input
                        key={index}
                        ref={(node) => {
                            refs.current[index] = node;
                        }}
                        className="ink-input ink-body ink-otp-cell"
                        dir="ltr"
                        inputMode="text"
                        autoComplete={index === 0 ? "one-time-code" : "off"}
                        maxLength={1}
                        value={char}
                        onChange={(event) => {
                            const next = normalizeChar(event.target.value);
                            setChar(index, next);
                            if (next && index < length - 1) {
                                refs.current[index + 1]?.focus();
                            }
                        }}
                        onKeyDown={(event) => onKeyDown(index, event)}
                        onPaste={onPaste}
                        aria-label={`Character ${index + 1}`}
                    />
                ))}
            </div>
        </label>
    );
}
