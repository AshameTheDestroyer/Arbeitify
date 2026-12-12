import { Pressable, StyleSheet, Text, View } from "react-native";
import { useInkTheme } from "./theme-context";
import type { CheckboxProps } from "./types";

export function Checkbox({ label, checked, onChange }: CheckboxProps) {
    const { palette, shades, accentContrast } = useInkTheme();
    return (
        <Pressable style={styles.row} onPress={() => onChange(!checked)}>
            <View
                style={[
                    styles.box,
                    {
                        borderColor: palette.line,
                        backgroundColor: checked ? shades.main : palette.paper,
                    },
                ]}
            >
                {checked ? <Text style={{ color: accentContrast, fontWeight: "900" }}>✓</Text> : null}
            </View>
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
    box: {
        width: 20,
        height: 20,
        borderWidth: 2,
        borderRadius: 4,
        alignItems: "center",
        justifyContent: "center",
    },
    label: {
        fontWeight: "700",
        fontSize: 15,
    },
});
