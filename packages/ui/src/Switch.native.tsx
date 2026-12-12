import { I18nManager, Pressable, StyleSheet, Text, View } from "react-native";
import { useInkTheme } from "./theme-context";
import type { SwitchProps } from "./types";

export function Switch({ label, checked, onChange }: SwitchProps) {
    const { palette, shades, accentContrast } = useInkTheme();
    const travel = I18nManager.isRTL ? -18 : 18;
    return (
        <Pressable style={styles.row} onPress={() => onChange(!checked)} accessibilityRole="switch" accessibilityState={{ checked }}>
            <View
                style={[
                    styles.track,
                    {
                        borderColor: palette.line,
                        backgroundColor: checked ? shades.main : palette.paper,
                    },
                ]}
            >
                <View
                    style={[
                        styles.thumb,
                        {
                            borderColor: palette.line,
                            backgroundColor: checked ? accentContrast : palette.field,
                            transform: [{ translateX: checked ? travel : 0 }],
                        },
                    ]}
                />
            </View>
            <Text style={[styles.label, { color: palette.ink }]}>{label}</Text>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    track: {
        width: 46,
        height: 26,
        borderWidth: 2,
        borderRadius: 999,
        padding: 3,
        justifyContent: "center",
    },
    thumb: {
        width: 14,
        height: 14,
        borderWidth: 2,
        borderRadius: 999,
    },
    label: {
        fontWeight: "700",
        fontSize: 15,
    },
});
