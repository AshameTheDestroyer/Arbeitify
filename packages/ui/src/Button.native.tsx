import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";
import { useInkTheme } from "./theme-context";
import type { ButtonProps } from "./types";

export function Button({ variant = "secondary", size = "md", active = false, loading = false, disabled, children, onPress, ariaLabel }: ButtonProps) {
    const { palette, shades, accentContrast } = useInkTheme();
    const isFilledAccent = variant === "primary" || active;
    const isGhost = variant === "ghost" && !active;
    const isSolid = variant === "solid" && !active;
    const isDanger = variant === "danger" && !active;
    const compact = size === "sm" || size === "icon-sm";
    const iconOnly = size === "icon" || size === "icon-sm";

    const backgroundColor = isFilledAccent ? shades.main : isSolid ? palette.ink : isDanger ? palette.danger : isGhost ? "transparent" : palette.field;
    const labelColor = isFilledAccent ? accentContrast : isSolid ? palette.inverse : isDanger ? palette.field : palette.ink;

    return (
        <Pressable
            disabled={disabled || loading}
            accessibilityLabel={ariaLabel}
            onPress={loading || disabled ? undefined : () => onPress?.()}
            style={({ pressed }) => [
                styles.base,
                compact ? styles.compact : null,
                iconOnly ? (compact ? styles.iconSmall : styles.icon) : null,
                {
                    backgroundColor,
                    borderColor: isGhost ? "transparent" : palette.line,
                    opacity: disabled ? 0.55 : 1,
                    transform: pressed && !disabled && !loading ? [{ translateX: 2 }, { translateY: 2 }] : [{ translateX: 0 }, { translateY: 0 }],
                    shadowOffset: pressed || isGhost || disabled ? { width: 0, height: 0 } : { width: 3, height: 3 },
                },
            ]}
        >
            {loading ? <ActivityIndicator color={labelColor} /> : <Text style={[styles.label, compact ? styles.labelCompact : null, { color: labelColor }]}>{children}</Text>}
        </Pressable>
    );
}

const styles = StyleSheet.create({
    base: {
        borderWidth: 3,
        borderRadius: 8,
        paddingVertical: 11,
        paddingHorizontal: 16,
        alignItems: "center",
        justifyContent: "center",
        shadowColor: "#17140F",
        shadowOpacity: 1,
        shadowRadius: 0,
        elevation: 0,
    },
    compact: {
        borderWidth: 2,
        paddingVertical: 7,
        paddingHorizontal: 11,
    },
    icon: {
        width: 44,
        height: 44,
        paddingVertical: 0,
        paddingHorizontal: 0,
    },
    iconSmall: {
        width: 34,
        height: 34,
        paddingVertical: 0,
        paddingHorizontal: 0,
    },
    label: {
        fontWeight: "800",
        letterSpacing: 0.6,
        textTransform: "uppercase",
        fontSize: 14,
    },
    labelCompact: {
        fontSize: 12,
    },
});
