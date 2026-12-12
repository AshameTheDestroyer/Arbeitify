"use client";

import type { ChoiceGroupProps } from "./types";

export function ChoiceGroup<T extends string = string>(props: ChoiceGroupProps<T>) {
    const { label, options, name, disabled = false } = props;
    const multiple = props.multiple === true;

    return (
        <div className="ink-choice-group">
            {label ? <div className="ink-label">{label}</div> : null}
            <div className="ink-choice-group-track" role={multiple ? "group" : "radiogroup"} aria-label={label} data-disabled={disabled ? "true" : undefined}>
                {options.map((option) => {
                    const selected = multiple ? props.values.includes(option.value) : props.value === option.value;
                    const optionDisabled = disabled || Boolean(option.disabled);
                    return (
                        <button
                            key={option.value}
                            type="button"
                            className="ink-choice-group-option"
                            role={multiple ? "checkbox" : "radio"}
                            aria-checked={selected}
                            aria-disabled={optionDisabled || undefined}
                            data-selected={selected ? "true" : undefined}
                            data-name={name}
                            disabled={optionDisabled}
                            onClick={() => {
                                if (optionDisabled) {
                                    return;
                                }
                                if (multiple) {
                                    const next = selected ? props.values.filter((item) => item !== option.value) : [...props.values, option.value];
                                    props.onChange(next);
                                    return;
                                }
                                props.onChange(option.value);
                            }}
                        >
                            <span className="ink-choice-group-mark" aria-hidden data-selected={selected ? "true" : undefined} />
                            <span className="ink-choice-group-label">{option.label}</span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
