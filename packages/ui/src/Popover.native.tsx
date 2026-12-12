import { useCallback, useRef, useState } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { useInkTheme } from "./theme-context";
import type { PopoverProps } from "./types";

export function Popover({ trigger, children, onOpenChange }: PopoverProps) {
    const { palette } = useInkTheme();
    const [open, setOpen] = useState(false);
    const anchor = useRef<HTMLButtonElement | null>(null);

    const setOpenState = useCallback(
        (next: boolean) => {
            setOpen(next);
            onOpenChange?.(next);
        },
        [onOpenChange],
    );
    const close = useCallback(() => setOpenState(false), [setOpenState]);

    return (
        <>
            {trigger({ ref: anchor, open, toggle: () => setOpenState(!open), panelId: "popover" })}
            <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
                <Pressable style={styles.scrim} onPress={close}>
                    <Pressable style={[styles.panel, { backgroundColor: palette.field, borderColor: palette.line, shadowColor: palette.shadow }]} onPress={() => undefined}>
                        <View>{typeof children === "function" ? children({ close }) : children}</View>
                    </Pressable>
                </Pressable>
            </Modal>
        </>
    );
}

const styles = StyleSheet.create({
    scrim: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
        backgroundColor: "rgba(0,0,0,0.4)",
    },
    panel: {
        width: "100%",
        maxWidth: 360,
        maxHeight: "80%",
        padding: 12,
        borderWidth: 3,
        borderRadius: 8,
        shadowOffset: { width: 4, height: 4 },
        shadowOpacity: 1,
        shadowRadius: 0,
    },
});
