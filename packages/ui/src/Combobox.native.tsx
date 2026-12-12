import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useInkTheme } from "./theme-context";
import { Popover } from "./Popover.native";
import type { ComboboxProps } from "./types";

export function Combobox<T extends string | number = string>({ options, value, onChange, label, ariaLabel, placeholder = "Select…", emptyMessage = "No options", disabled }: ComboboxProps<T>) {
    const { palette } = useInkTheme();
    const selected = options.find((option) => option.value === value);

    return (
        <View style={styles.field}>
            {label ? <Text style={[styles.label, { color: palette.muted }]}>{label}</Text> : null}
            <Popover
                label={label ?? ariaLabel ?? "Options"}
                trigger={({ toggle }) => (
                    <Pressable
                        disabled={disabled}
                        accessibilityRole="combobox"
                        accessibilityLabel={ariaLabel ?? label}
                        onPress={toggle}
                        style={[styles.trigger, { borderColor: palette.line, backgroundColor: palette.paper, shadowColor: palette.shadow, opacity: disabled ? 0.55 : 1 }]}
                    >
                        <Text style={{ color: selected ? palette.ink : palette.muted, fontSize: 16 }}>{selected?.label ?? placeholder}</Text>
                    </Pressable>
                )}
            >
                {({ close }) => (
                    <ScrollView style={styles.list}>
                        {options.length === 0 ? <Text style={{ color: palette.muted, padding: 8 }}>{emptyMessage}</Text> : null}
                        {options.map((option) => (
                            <Pressable
                                key={String(option.value)}
                                disabled={option.disabled}
                                accessibilityRole="menuitem"
                                accessibilityState={{ selected: option.value === value }}
                                onPress={() => {
                                    onChange(option.value);
                                    close();
                                }}
                                style={[styles.option, option.value === value ? { backgroundColor: palette.paper } : null]}
                            >
                                <Text style={{ color: palette.ink, fontWeight: option.value === value ? "800" : "600", fontSize: 16 }}>{option.label}</Text>
                            </Pressable>
                        ))}
                    </ScrollView>
                )}
            </Popover>
        </View>
    );
}

const styles = StyleSheet.create({
    field: {
        gap: 8,
        width: "100%",
    },
    label: {
        fontSize: 12,
        fontWeight: "700",
        letterSpacing: 1.4,
        textTransform: "uppercase",
    },
    trigger: {
        borderWidth: 3,
        borderRadius: 8,
        paddingHorizontal: 14,
        paddingVertical: 12,
        shadowOffset: { width: 4, height: 4 },
        shadowOpacity: 1,
        shadowRadius: 0,
    },
    list: {
        maxHeight: 280,
    },
    option: {
        paddingHorizontal: 12,
        paddingVertical: 12,
        borderRadius: 6,
    },
});
