import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useInkTheme } from "./theme-context";
import type { ToastApi, ToastItem, ToastTone } from "./types";

const ToastContext = createContext<ToastApi | null>(null);

function createId() {
    return `toast-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function ToastProvider({ children }: { children: ReactNode }) {
    const { palette, shades, accentContrast } = useInkTheme();
    const [items, setItems] = useState<ToastItem[]>([]);

    const dismiss = useCallback((id: string) => {
        setItems((current) => current.filter((item) => item.id !== id));
    }, []);

    const push = useCallback(
        (message: string, tone: ToastTone = "neutral") => {
            const id = createId();
            setItems((current) => [...current, { id, message, tone }]);
            setTimeout(() => dismiss(id), 4200);
        },
        [dismiss],
    );

    const api = useMemo(() => ({ push, dismiss }), [push, dismiss]);

    return (
        <ToastContext.Provider value={api}>
            <View style={styles.fill}>
                {children}
                <View pointerEvents="box-none" style={styles.stack}>
                    {items.map((item) => {
                        const tone = item.tone ?? "neutral";
                        const backgroundColor = tone === "accent" ? shades.main : tone === "danger" ? palette.danger : palette.field;
                        const color = tone === "accent" ? accentContrast : tone === "danger" ? palette.field : palette.ink;
                        return (
                            <Pressable key={item.id} onPress={() => dismiss(item.id)} style={[styles.toast, { backgroundColor, borderColor: palette.line, shadowColor: palette.shadow }]}>
                                <Text style={[styles.message, { color }]}>{item.message}</Text>
                            </Pressable>
                        );
                    })}
                </View>
            </View>
        </ToastContext.Provider>
    );
}

export function useToast() {
    const api = useContext(ToastContext);
    if (!api) {
        throw new Error("useToast requires ToastProvider");
    }
    return api;
}

const styles = StyleSheet.create({
    fill: {
        flex: 1,
    },
    stack: {
        position: "absolute",
        start: 16,
        end: 16,
        bottom: 24,
        gap: 8,
    },
    toast: {
        borderWidth: 3,
        borderRadius: 8,
        paddingHorizontal: 14,
        paddingVertical: 12,
        shadowOffset: { width: 3, height: 3 },
        shadowOpacity: 1,
        shadowRadius: 0,
        elevation: 3,
    },
    message: {
        fontWeight: "700",
        fontSize: 14,
    },
});
