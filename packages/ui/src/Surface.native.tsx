import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { useInkTheme } from "./theme-context";
import type { SurfaceProps } from "./types";

export function Surface({ children, style }: SurfaceProps) {
    const { palette } = useInkTheme();
    return (
        <View
            style={[
                styles.base,
                {
                    backgroundColor: palette.field,
                    borderColor: palette.line,
                    shadowColor: palette.shadow,
                },
                style as StyleProp<ViewStyle>,
            ]}
        >
            {children as ReactNode}
        </View>
    );
}

const styles = StyleSheet.create({
    base: {
        borderWidth: 3,
        borderRadius: 8,
        padding: 24,
        shadowOffset: { width: 4, height: 4 },
        shadowOpacity: 1,
        shadowRadius: 0,
        elevation: 0,
    },
});
