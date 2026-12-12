import { useRef, type ElementRef } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { useInkTheme } from "./theme-context";
import type { OtpInputProps } from "./types";

type OtpCell = ElementRef<typeof TextInput>;

function normalizeCode(value: string, length: number): string {
    return value
        .replace(/[^A-Za-z0-9]/g, "")
        .toUpperCase()
        .slice(0, length);
}

export function OtpInput({ value, onChange, length = 6, label = "Code" }: OtpInputProps) {
    const { palette } = useInkTheme();
    const refs = useRef<Array<OtpCell | null>>([]);
    const chars = Array.from({ length }, (_, index) => value[index] ?? "");

    function focusCell(index: number) {
        refs.current[index]?.focus();
    }

    function setChar(index: number, raw: string) {
        const cleaned = normalizeCode(raw, length);
        if (cleaned.length > 1) {
            onChange(cleaned);
            focusCell(Math.min(cleaned.length, length - 1));
            return;
        }
        const next = chars.slice();
        next[index] = cleaned.slice(-1);
        const joined = next.join("").slice(0, length);
        onChange(joined);
        if (cleaned && index < length - 1) {
            focusCell(index + 1);
        }
    }

    return (
        <View style={styles.field}>
            <Text style={[styles.label, { color: palette.muted }]}>{label}</Text>
            <View style={styles.row}>
                {chars.map((char, index) => (
                    <TextInput
                        key={index}
                        ref={(node) => {
                            refs.current[index] = node;
                        }}
                        value={char}
                        onChangeText={(text) => setChar(index, text)}
                        onKeyPress={({ nativeEvent }) => {
                            if (nativeEvent.key === "Backspace" && !chars[index] && index > 0) {
                                focusCell(index - 1);
                            }
                        }}
                        style={[
                            styles.cell,
                            {
                                borderColor: palette.line,
                                backgroundColor: palette.paper,
                                color: palette.ink,
                                shadowColor: palette.shadow,
                            },
                        ]}
                        autoCapitalize="characters"
                        autoCorrect={false}
                        maxLength={index === 0 ? length : 1}
                        textAlign="center"
                        accessibilityLabel={`Character ${index + 1}`}
                    />
                ))}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    field: {
        gap: 8,
        width: "100%",
        alignItems: "center",
        direction: "ltr",
    },
    label: {
        fontSize: 12,
        fontWeight: "700",
        letterSpacing: 1.4,
        textTransform: "uppercase",
        alignSelf: "center",
        writingDirection: "ltr",
    },
    row: {
        flexDirection: "row",
        justifyContent: "center",
        flexWrap: "wrap",
        gap: 8,
        width: "100%",
        direction: "ltr",
    },
    cell: {
        width: 44,
        height: 52,
        borderWidth: 3,
        borderRadius: 8,
        fontSize: 18,
        fontWeight: "700",
        shadowOffset: { width: 3, height: 3 },
        shadowOpacity: 1,
        shadowRadius: 0,
        writingDirection: "ltr",
    },
});
