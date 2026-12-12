import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Button } from "./Button";
import { useInkTheme } from "./theme-context";
import type { ConfirmDialogProps } from "./types";

export function ConfirmDialog({ open, title, description, confirmLabel = "Confirm", cancelLabel = "Cancel", danger = false, pending = false, onConfirm, onCancel }: ConfirmDialogProps) {
    const { palette } = useInkTheme();
    return (
        <Modal visible={open} transparent animationType="fade" onRequestClose={pending ? undefined : onCancel}>
            <View style={styles.root}>
                <Pressable style={[styles.scrim, { backgroundColor: "rgba(0,0,0,0.55)" }]} onPress={pending ? undefined : onCancel} />
                <View style={[styles.panel, { backgroundColor: palette.field, borderColor: palette.line, shadowColor: palette.shadow }]}>
                    <Text style={[styles.title, { color: palette.ink }]}>{title}</Text>
                    {description ? <Text style={[styles.description, { color: palette.muted }]}>{description}</Text> : null}
                    <View style={styles.actions}>
                        <Button variant="secondary" disabled={pending} onPress={onCancel}>
                            {cancelLabel}
                        </Button>
                        <Button variant={danger ? "danger" : "primary"} loading={pending} onPress={onConfirm}>
                            {confirmLabel}
                        </Button>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        justifyContent: "center",
        padding: 24,
    },
    scrim: {
        ...StyleSheet.absoluteFill,
    },
    panel: {
        borderWidth: 3,
        borderRadius: 8,
        padding: 20,
        gap: 12,
        shadowOffset: { width: 6, height: 6 },
        shadowOpacity: 1,
        shadowRadius: 0,
        elevation: 4,
    },
    title: {
        fontSize: 22,
        fontWeight: "800",
    },
    description: {
        fontSize: 15,
        lineHeight: 22,
    },
    actions: {
        flexDirection: "row",
        justifyContent: "flex-end",
        flexWrap: "wrap",
        gap: 12,
        marginTop: 8,
    },
});
