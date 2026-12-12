import { StyleSheet, Text, TextInput, View } from "react-native";
import { useInkTheme } from "./theme-context";
import type { TextAreaProps } from "./types";

export function TextArea({ label, error, value, defaultValue, placeholder, onChangeText, rows = 4, maxLength, dir }: TextAreaProps) {
    const { palette } = useInkTheme();
    const minHeight = Math.max(96, rows * 24);
    return (
        <View style={styles.field}>
            <Text style={[styles.label, { color: palette.muted }]}>{label}</Text>
            <TextInput
                style={[
                    styles.input,
                    {
                        borderColor: error ? palette.danger : palette.line,
                        backgroundColor: palette.paper,
                        color: palette.ink,
                        shadowColor: palette.shadow,
                        minHeight,
                    },
                    dir ? { textAlign: dir === "rtl" ? "right" : "left", writingDirection: dir } : null,
                ]}
                value={value}
                defaultValue={defaultValue}
                placeholder={placeholder}
                placeholderTextColor={palette.muted}
                onChangeText={onChangeText}
                multiline
                textAlignVertical="top"
                maxLength={maxLength}
            />
            {error ? <Text style={{ color: palette.danger }}>{error}</Text> : null}
        </View>
    );
}

const styles = StyleSheet.create({
    field: {
        gap: 8,
        width: "100%",
    },
    label: {
        fontSize: 12,
        fontWeight: "700",
        letterSpacing: 1.4,
        textTransform: "uppercase",
    },
    input: {
        borderWidth: 3,
        borderRadius: 8,
        paddingHorizontal: 14,
        paddingVertical: 12,
        fontSize: 16,
        shadowOffset: { width: 4, height: 4 },
        shadowOpacity: 1,
        shadowRadius: 0,
    },
});
