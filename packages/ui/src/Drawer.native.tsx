import type { ReactNode } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Button } from "./Button";
import { useInkTheme } from "./theme-context";
import type { DrawerProps } from "./types";

export function Drawer({ open, title, onClose, side = "start", children }: DrawerProps) {
    const { palette } = useInkTheme();
    return (
        <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
            <View style={styles.root}>
                <Pressable style={styles.scrim} onPress={onClose} />
                <View style={[styles.panel, side === "end" ? styles.end : styles.start, { backgroundColor: palette.field, borderColor: palette.line, shadowColor: palette.shadow }]}>
                    <View style={styles.head}>
                        <Text style={[styles.title, { color: palette.ink }]}>{title}</Text>
                        <Button variant="ghost" size="icon-sm" ariaLabel="Close" onPress={onClose}>
                            ×
                        </Button>
                    </View>
                    <View style={styles.body}>{children as ReactNode}</View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        flexDirection: "row",
    },
    scrim: {
        ...StyleSheet.absoluteFill,
        backgroundColor: "rgba(0,0,0,0.55)",
    },
    panel: {
        width: "82%",
        maxWidth: 360,
        height: "100%",
        borderWidth: 3,
        paddingTop: 18,
        shadowOffset: { width: 4, height: 0 },
        shadowOpacity: 1,
        shadowRadius: 0,
        elevation: 6,
    },
    start: {
        marginEnd: "auto",
    },
    end: {
        marginStart: "auto",
    },
    head: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 16,
        marginBottom: 8,
        gap: 12,
    },
    title: {
        flex: 1,
        fontSize: 20,
        fontWeight: "800",
    },
    body: {
        flex: 1,
        paddingHorizontal: 16,
        paddingBottom: 16,
    },
});
