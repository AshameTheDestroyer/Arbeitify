import { StyleSheet, Text, View } from "react-native";
import { useInkTheme } from "./theme-context";
import type { BadgeProps } from "./types";

export function Badge({ tone = "neutral", children }: BadgeProps) {
    const { palette, shades, accentContrast } = useInkTheme();
    const backgroundColor = tone === "accent" ? shades.main : palette.paper;
    const color = tone === "accent" ? accentContrast : tone === "danger" ? palette.danger : palette.muted;
    const borderColor = tone === "danger" ? palette.danger : palette.line;
    return (
        <View style={[styles.badge, { backgroundColor, borderColor }]}>
            <Text style={[styles.label, { color }]}>{children}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    badge: {
        alignSelf: "flex-start",
        borderWidth: 2,
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 3,
    },
    label: {
        fontSize: 11,
        fontWeight: "800",
        letterSpacing: 0.8,
        textTransform: "uppercase",
    },
});
