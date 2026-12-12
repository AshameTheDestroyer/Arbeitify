import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useInkTheme } from "./theme-context";
import type { TabsProps } from "./types";

export function Tabs({ items, value, onChange, ariaLabel }: TabsProps) {
    const { palette, shades, accentContrast } = useInkTheme();
    return (
        <ScrollView horizontal accessibilityRole="tablist" accessibilityLabel={ariaLabel} contentContainerStyle={styles.row}>
            {items.map((item) => {
                const selected = item.id === value;
                return (
                    <Pressable
                        key={item.id}
                        accessibilityRole="tab"
                        accessibilityState={{ selected, disabled: !!item.disabled }}
                        disabled={item.disabled}
                        onPress={() => onChange(item.id)}
                        style={[
                            styles.tab,
                            {
                                borderColor: palette.line,
                                backgroundColor: selected ? shades.main : palette.field,
                                opacity: item.disabled ? 0.45 : 1,
                            },
                        ]}
                    >
                        <Text style={[styles.label, { color: selected ? accentContrast : palette.ink }]}>{item.label}</Text>
                    </Pressable>
                );
            })}
            <View />
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        gap: 8,
        paddingVertical: 4,
    },
    tab: {
        borderWidth: 3,
        borderRadius: 8,
        paddingHorizontal: 14,
        paddingVertical: 8,
        shadowColor: "#17140F",
        shadowOffset: { width: 3, height: 3 },
        shadowOpacity: 1,
        shadowRadius: 0,
        elevation: 2,
    },
    label: {
        fontWeight: "800",
        fontSize: 14,
    },
});
