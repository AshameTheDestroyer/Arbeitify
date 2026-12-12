import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useInkTheme } from "./theme-context";
import type { SuidChipProps } from "./types";

export function SuidChip({ suid, editable = false, onEditSlug, copyLabel = "Copy", editLabel = "Edit slug" }: SuidChipProps) {
    const { palette } = useInkTheme();
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState(suid.split(".")[0] ?? "");

    if (editing && editable) {
        return (
            <View style={styles.row}>
                <TextInput
                    value={draft}
                    onChangeText={setDraft}
                    style={[styles.input, { borderColor: palette.line, color: palette.ink, backgroundColor: palette.paper }]}
                    autoCapitalize="none"
                    accessibilityLabel={editLabel}
                />
                <Pressable
                    onPress={() => {
                        onEditSlug?.(draft);
                        setEditing(false);
                    }}
                >
                    <Text style={{ color: palette.ink, fontWeight: "800" }}>Save</Text>
                </Pressable>
            </View>
        );
    }

    return (
        <View style={styles.row}>
            <Text style={[styles.value, { color: palette.ink }]}>{suid}</Text>
            {editable ? (
                <Pressable onPress={() => setEditing(true)}>
                    <Text style={{ color: palette.muted, fontWeight: "700" }}>{editLabel}</Text>
                </Pressable>
            ) : (
                <Text style={{ color: palette.muted }}>{copyLabel}</Text>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        flexWrap: "wrap",
    },
    value: {
        fontFamily: "monospace",
        fontWeight: "700",
        writingDirection: "ltr",
    },
    input: {
        minWidth: 140,
        borderWidth: 2,
        borderRadius: 8,
        paddingHorizontal: 8,
        paddingVertical: 6,
    },
});
