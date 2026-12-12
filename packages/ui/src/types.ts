import type { ReactNode, Ref, RefObject } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "solid" | "danger";

export type ButtonSize = "md" | "sm" | "icon" | "icon-sm";

export type ButtonProps = {
    variant?: ButtonVariant;
    size?: ButtonSize;
    active?: boolean;
    loading?: boolean;
    disabled?: boolean;
    children?: ReactNode;
    onPress?: (event?: unknown) => void;
    type?: "button" | "submit" | "reset";
    className?: string;
    ariaLabel?: string;
    title?: string;
    ariaExpanded?: boolean;
    ariaPressed?: boolean;
    ariaHasPopup?: "menu" | "dialog" | "listbox";
    ariaControls?: string;
    ariaCurrent?: "page";
    form?: string;
    buttonRef?: Ref<unknown>;
};

export type SurfaceProps = {
    children?: ReactNode;
    style?: Record<string, unknown> | unknown;
    className?: string;
};

export type ProseProps = {
    children?: ReactNode;
    dir?: "ltr" | "rtl";
    lang?: string;
    className?: string;
    style?: Record<string, unknown> | unknown;
};

export type MixedInlineProps = {
    children?: ReactNode;
    className?: string;
    style?: Record<string, unknown> | unknown;
};

export type SuidChipProps = {
    suid: string;
    editable?: boolean;
    onEditSlug?: (nextSlug: string) => void;
    copyLabel?: string;
    editLabel?: string;
};

export type TextFieldProps = {
    label: string;
    error?: string;
    value?: string;
    defaultValue?: string;
    placeholder?: string;
    onChangeText?: (value: string) => void;
    secureTextEntry?: boolean;
    autoCapitalize?: "none" | "sentences" | "words" | "characters";
    keyboardType?: "default" | "email-address" | "numeric" | "number-pad";
    autoComplete?: string;
    required?: boolean;
    minLength?: number;
    dir?: "ltr" | "rtl";
    className?: string;
};

export type TextAreaProps = {
    label: string;
    error?: string;
    value?: string;
    defaultValue?: string;
    placeholder?: string;
    onChangeText?: (value: string) => void;
    rows?: number;
    maxLength?: number;
    required?: boolean;
    dir?: "ltr" | "rtl";
    className?: string;
};

export type PasswordFieldProps = Omit<TextFieldProps, "secureTextEntry" | "keyboardType"> & {
    defaultVisible?: boolean;
    showLabel?: string;
    hideLabel?: string;
};

export type CheckboxProps = {
    label: string;
    checked: boolean;
    onChange: (next: boolean) => void;
};

export type RadioProps = {
    label: string;
    checked: boolean;
    onChange: () => void;
    name?: string;
};

export type ChoiceGroupOption<T extends string = string> = {
    value: T;
    label: string;
    disabled?: boolean;
};

export type ChoiceGroupProps<T extends string = string> = {
    label?: string;
    options: ChoiceGroupOption<T>[];
    name?: string;
    disabled?: boolean;
} & (
    | {
          multiple?: false;
          value: T;
          onChange: (value: T) => void;
          values?: never;
      }
    | {
          multiple: true;
          values: T[];
          onChange: (values: T[]) => void;
          value?: never;
      }
);

export type SwitchProps = {
    label: string;
    checked: boolean;
    onChange: (next: boolean) => void;
};

export type OtpInputProps = {
    value: string;
    onChange: (value: string) => void;
    length?: number;
    label?: string;
};

export type PopoverTriggerRenderProps = {
    ref: RefObject<HTMLButtonElement | null>;
    open: boolean;
    toggle: () => void;
    panelId: string;
};

export type PopoverProps = {
    label: string;
    trigger: (props: PopoverTriggerRenderProps) => ReactNode;
    children: ReactNode | ((api: { close: () => void }) => ReactNode);
    align?: "start" | "end";
    width?: string;
    matchWidth?: boolean;
    onOpenChange?: (open: boolean) => void;
    role?: "dialog" | "menu";
};

export type ComboboxOption<T extends string | number = string> = {
    value: T;
    label: string;
    description?: string;
    disabled?: boolean;
    swatch?: string;
};

export type ComboboxProps<T extends string | number = string> = {
    options: ComboboxOption<T>[];
    value: T | null;
    onChange: (value: T) => void;
    label?: string;
    ariaLabel?: string;
    placeholder?: string;
    searchable?: boolean;
    searchPlaceholder?: string;
    emptyMessage?: string;
    disabled?: boolean;
    size?: "md" | "sm";
    align?: "start" | "end";
    inline?: boolean;
};

export type BadgeTone = "accent" | "danger" | "neutral";

export type BadgeProps = {
    tone?: BadgeTone;
    children?: ReactNode;
};

export type TabItem = {
    id: string;
    label: string;
    disabled?: boolean;
};

export type TabsProps = {
    items: TabItem[];
    value: string;
    onChange: (id: string) => void;
    ariaLabel?: string;
};

export type SelectProps<T extends string | number = string> = Omit<ComboboxProps<T>, "searchable">;

export type FileButtonProps = {
    label: string;
    accept?: string;
    multiple?: boolean;
    disabled?: boolean;
    pending?: boolean;
    ariaLabel?: string;
    onFiles: (files: FileList) => void;
};

export type ConfirmDialogProps = {
    open: boolean;
    title: string;
    description?: string;
    confirmLabel?: string;
    cancelLabel?: string;
    danger?: boolean;
    pending?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
};

export type ModalSize = "sm" | "md" | "lg";

export type ModalProps = {
    open: boolean;
    title: string;
    description?: string;
    onClose: () => void;
    children?: ReactNode;
    footer?: ReactNode;
    size?: ModalSize;
    pending?: boolean;
};

export type ChecklistOption<T extends string | number = string> = {
    value: T;
    label: string;
    description?: string;
};

export type ChecklistComboboxProps<T extends string | number = string> = {
    options: ChecklistOption<T>[];
    value: T[];
    onChange: (value: T[]) => void;
    label?: string;
    ariaLabel?: string;
    placeholder?: string;
    searchPlaceholder?: string;
    emptyMessage?: string;
    disabled?: boolean;
    pageSize?: number;
    hasMore?: boolean;
    loadingMore?: boolean;
    onLoadMore?: () => void;
};

export type ToastTone = "neutral" | "accent" | "danger";

export type ToastItem = {
    id: string;
    message: string;
    tone?: ToastTone;
};

export type ToastApi = {
    push: (message: string, tone?: ToastTone) => void;
    dismiss: (id: string) => void;
};

export type DrawerSide = "start" | "end";

export type DrawerProps = {
    open: boolean;
    title: string;
    onClose: () => void;
    side?: DrawerSide;
    children?: ReactNode;
};

export type TreeNode = {
    id: string;
    label: string;
    children?: TreeNode[];
};

export type TreeProps = {
    nodes: TreeNode[];
    selectedId?: string | null;
    onSelect?: (id: string) => void;
    ariaLabel?: string;
};

export type BreadcrumbItem = {
    id: string;
    label: string;
    href?: string;
    onPress?: () => void;
};

export type BreadcrumbsProps = {
    items: BreadcrumbItem[];
    ariaLabel?: string;
    separator?: ReactNode;
    className?: string;
};
