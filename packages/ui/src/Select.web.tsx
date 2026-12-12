"use client";

import { Combobox } from "./Combobox";
import type { SelectProps } from "./types";

export function Select<T extends string | number = string>(props: SelectProps<T>) {
    return <Combobox {...props} searchable={false} />;
}
