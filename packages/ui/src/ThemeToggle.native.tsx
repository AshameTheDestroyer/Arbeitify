import { Pressable, StyleSheet, View } from "react-native";
import { useInkTheme } from "./theme-context";

function SunIcon({ color }: { color: string }) {
    return (
        <View style={styles.icon}>
            <View style={[styles.sunCore, { borderColor: color }]} />
            <View style={[styles.ray, styles.rayN, { backgroundColor: color }]} />
            <View style={[styles.ray, styles.rayS, { backgroundColor: color }]} />
            <View style={[styles.ray, styles.rayE, { backgroundColor: color }]} />
            <View style={[styles.ray, styles.rayW, { backgroundColor: color }]} />
            <View style={[styles.rayDiag, styles.rayNE, { backgroundColor: color }]} />
            <View style={[styles.rayDiag, styles.rayNW, { backgroundColor: color }]} />
            <View style={[styles.rayDiag, styles.raySE, { backgroundColor: color }]} />
            <View style={[styles.rayDiag, styles.raySW, { backgroundColor: color }]} />
        </View>
    );
}

function MoonIcon({ color, cut }: { color: string; cut: string }) {
    return (
        <View style={styles.icon}>
            <View style={[styles.moonDisc, { backgroundColor: color }]} />
            <View style={[styles.moonCut, { backgroundColor: cut }]} />
        </View>
    );
}

export function ThemeToggle() {
    const { browseMode: mode, palette, toggleMode } = useInkTheme();
    const nextIsDark = mode === "light";

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={nextIsDark ? "Switch to dark mode" : "Switch to light mode"}
            onPress={() => toggleMode()}
            style={({ pressed }) => [
                styles.button,
                {
                    backgroundColor: palette.field,
                    borderColor: palette.line,
                    shadowColor: palette.shadow,
                    transform: pressed ? [{ translateX: 2 }, { translateY: 2 }] : [{ translateX: 0 }, { translateY: 0 }],
                    shadowOffset: pressed ? { width: 0, height: 0 } : { width: 3, height: 3 },
                },
            ]}
        >
            {nextIsDark ? <MoonIcon color={palette.ink} cut={palette.field} /> : <SunIcon color={palette.ink} />}
        </Pressable>
    );
}

const styles = StyleSheet.create({
    button: {
        width: 44,
        height: 44,
        borderWidth: 3,
        borderRadius: 8,
        alignItems: "center",
        justifyContent: "center",
        shadowOpacity: 1,
        shadowRadius: 0,
        elevation: 0,
    },
    icon: {
        width: 20,
        height: 20,
        alignItems: "center",
        justifyContent: "center",
    },
    sunCore: {
        width: 8,
        height: 8,
        borderRadius: 4,
        borderWidth: 2.5,
    },
    ray: {
        position: "absolute",
        width: 2.5,
        height: 3.5,
        borderRadius: 1,
    },
    rayDiag: {
        position: "absolute",
        width: 2.5,
        height: 3.5,
        borderRadius: 1,
    },
    rayN: { top: 0 },
    rayS: { bottom: 0 },
    rayE: { right: 0, width: 3.5, height: 2.5 },
    rayW: { left: 0, width: 3.5, height: 2.5 },
    rayNE: { top: 2, right: 2, transform: [{ rotate: "45deg" }] },
    rayNW: { top: 2, left: 2, transform: [{ rotate: "-45deg" }] },
    raySE: { bottom: 2, right: 2, transform: [{ rotate: "-45deg" }] },
    raySW: { bottom: 2, left: 2, transform: [{ rotate: "45deg" }] },
    moonDisc: {
        width: 14,
        height: 14,
        borderRadius: 7,
        marginStart: 3,
    },
    moonCut: {
        position: "absolute",
        width: 11,
        height: 11,
        borderRadius: 6,
        left: 0,
        top: 2,
    },
});
