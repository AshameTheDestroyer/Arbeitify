import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useInkTheme } from "./theme-context";
import type { PasswordFieldProps } from "./types";

function EyeGlyph({ color, struck }: { color: string; struck?: boolean }) {
    return (
        <View style={styles.glyph}>
            <View style={[styles.eyeOuter, { borderColor: color }]} />
            <View style={[styles.eyePupil, { backgroundColor: color }]} />
            {struck ? <View style={[styles.eyeStrike, { backgroundColor: color }]} /> : null}
        </View>
    );
}

export function PasswordField({
    label,
    error,
    value,
    defaultValue,
    placeholder,
    onChangeText,
    autoCapitalize,
    autoComplete,
    defaultVisible = false,
    showLabel = "Show password",
    hideLabel = "Hide password",
}: PasswordFieldProps) {
    const { palette } = useInkTheme();
    const [visible, setVisible] = useState(defaultVisible);

    return (
        <View style={styles.field}>
            <Text style={[styles.label, { color: palette.muted }]}>{label}</Text>
            <View
                style={[
                    styles.inputWrap,
                    {
                        borderColor: error ? palette.danger : palette.line,
                        backgroundColor: palette.paper,
                        shadowColor: palette.shadow,
                    },
                ]}
            >
                <TextInput
                    style={[styles.input, { color: palette.ink }]}
                    value={value}
                    defaultValue={defaultValue}
                    placeholder={placeholder}
                    placeholderTextColor={palette.muted}
                    onChangeText={onChangeText}
                    secureTextEntry={!visible}
                    autoCapitalize={autoCapitalize}
                    autoComplete={autoComplete as never}
                    textContentType="password"
                />
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={visible ? hideLabel : showLabel}
                    accessibilityState={{ selected: visible }}
                    onPress={() => setVisible((current) => !current)}
                    style={styles.toggle}
                >
                    <EyeGlyph color={palette.ink} struck={visible} />
                </Pressable>
            </View>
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
    inputWrap: {
        borderWidth: 3,
        borderRadius: 8,
        flexDirection: "row",
        alignItems: "center",
        shadowOffset: { width: 4, height: 4 },
        shadowOpacity: 1,
        shadowRadius: 0,
    },
    input: {
        flex: 1,
        paddingHorizontal: 14,
        paddingVertical: 12,
        fontSize: 16,
    },
    toggle: {
        width: 40,
        height: 40,
        alignItems: "center",
        justifyContent: "center",
    },
    glyph: {
        width: 18,
        height: 18,
        alignItems: "center",
        justifyContent: "center",
    },
    eyeOuter: {
        width: 16,
        height: 10,
        borderWidth: 2,
        borderRadius: 8,
    },
    eyePupil: {
        position: "absolute",
        width: 4,
        height: 4,
        borderRadius: 2,
    },
    eyeStrike: {
        position: "absolute",
        width: 18,
        height: 2,
        transform: [{ rotate: "-45deg" }],
    },
});
