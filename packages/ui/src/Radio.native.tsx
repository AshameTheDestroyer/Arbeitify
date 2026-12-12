import { Pressable, StyleSheet, Text, View } from "react-native";
import { useInkTheme } from "./theme-context";
import type { RadioProps } from "./types";

export function Radio({ label, checked, onChange }: RadioProps) {
    const { palette, shades } = useInkTheme();
    return (
        <Pressable style={styles.row} onPress={onChange} accessibilityRole="radio" accessibilityState={{ selected: checked }}>
            <View style={[styles.outer, { borderColor: palette.line, backgroundColor: palette.paper }]}>{checked ? <View style={[styles.inner, { backgroundColor: shades.main }]} /> : null}</View>
            <Text style={[styles.label, { color: palette.ink }]}>{label}</Text>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
    },
    outer: {
        width: 20,
        height: 20,
        borderWidth: 2,
        borderRadius: 999,
        alignItems: "center",
        justifyContent: "center",
    },
    inner: {
        width: 9,
        height: 9,
        borderRadius: 999,
    },
    label: {
        fontWeight: "700",
        fontSize: 15,
    },
});
