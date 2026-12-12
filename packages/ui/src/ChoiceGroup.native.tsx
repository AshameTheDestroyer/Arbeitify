import { Pressable, Text, View } from "react-native";
import type { ChoiceGroupProps } from "./types";
import { useInkTheme } from "./theme-context";

export function ChoiceGroup<T extends string = string>(props: ChoiceGroupProps<T>) {
    const { label, options, disabled = false } = props;
    const multiple = props.multiple === true;
    const { palette, shades } = useInkTheme();

    return (
        <View style={{ gap: 8 }}>
            {label ? <Text style={{ color: palette.muted, fontWeight: "700" }}>{label}</Text> : null}
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {options.map((option) => {
                    const selected = multiple ? props.values.includes(option.value) : props.value === option.value;
                    const optionDisabled = disabled || Boolean(option.disabled);
                    return (
                        <Pressable
                            key={option.value}
                            disabled={optionDisabled}
                            onPress={() => {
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
                            style={{
                                flexDirection: "row",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: 8,
                                minWidth: 88,
                                paddingVertical: 11,
                                paddingHorizontal: 16,
                                borderWidth: 3,
                                borderColor: selected ? shades.main : palette.line,
                                backgroundColor: palette.field,
                                opacity: optionDisabled ? 0.45 : 1,
                                shadowColor: palette.shadow,
                                shadowOffset: { width: selected ? 4 : 3, height: selected ? 4 : 3 },
                                shadowOpacity: 1,
                                shadowRadius: 0,
                                elevation: selected ? 4 : 3,
                            }}
                        >
                            <View
                                style={{
                                    width: 14,
                                    height: 14,
                                    borderWidth: 2,
                                    borderColor: palette.line,
                                    backgroundColor: selected ? shades.main : palette.paper,
                                }}
                            />
                            <Text style={{ color: palette.ink, fontWeight: "800" }}>{option.label}</Text>
                        </Pressable>
                    );
                })}
            </View>
        </View>
    );
}
