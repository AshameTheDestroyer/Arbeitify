import { Text, type StyleProp, type TextStyle } from "react-native";
import type { MixedInlineProps } from "./types";

export function MixedInline({ children, className: _className, style }: MixedInlineProps) {
    return <Text style={[{ writingDirection: "ltr" }, style as StyleProp<TextStyle>]}>{children as string}</Text>;
}
