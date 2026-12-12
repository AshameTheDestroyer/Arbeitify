import { Pressable, StyleSheet, Text, View } from "react-native";
import { useInkTheme } from "./theme-context";
import type { BreadcrumbsProps } from "./types";

export function Breadcrumbs({ items, ariaLabel = "Breadcrumb", separator = "/" }: BreadcrumbsProps) {
    const { palette, shades } = useInkTheme();

    if (items.length === 0) {
        return null;
    }

    return (
        <View accessibilityRole="summary" accessibilityLabel={ariaLabel} style={styles.row}>
            {items.map((item, index) => {
                const current = index === items.length - 1;
                const color = current ? palette.ink : palette.muted;
                const node =
                    current || !item.onPress ? (
                        <Text style={[styles.label, { color }, current ? styles.current : null]}>{item.label}</Text>
                    ) : (
                        <Pressable onPress={item.onPress} accessibilityRole="link">
                            <Text style={[styles.label, { color: shades.main }]}>{item.label}</Text>
                        </Pressable>
                    );

                return (
                    <View key={item.id} style={styles.item}>
                        {index > 0 ? <Text style={[styles.sep, { color: palette.muted }]}>{separator}</Text> : null}
                        {node}
                    </View>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 4,
    },
    item: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
    },
    sep: {
        fontSize: 14,
        fontWeight: "700",
    },
    label: {
        fontSize: 14,
        fontWeight: "700",
    },
    current: {
        fontWeight: "800",
    },
});
