import { Text, View, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import { useInkTheme } from "./theme-context";
import type { ProseProps } from "./types";

export function Prose({ children, dir = "ltr", lang, className: _className, style }: ProseProps) {
    const { palette } = useInkTheme();
    const writingDirection = dir === "rtl" ? "rtl" : "ltr";
    return (
        <View
            accessibilityLanguage={lang}
            style={[
                {
                    direction: writingDirection,
                    width: "100%",
                },
                style as StyleProp<ViewStyle>,
            ]}
        >
            <Text
                style={
                    {
                        color: palette.ink,
                        fontSize: 16,
                        lineHeight: 26,
                        writingDirection,
                        textAlign: dir === "rtl" ? "right" : "left",
                    } as TextStyle
                }
            >
                {children as string}
            </Text>
        </View>
    );
}
