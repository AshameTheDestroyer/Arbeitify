import { Text, View } from "react-native";
import type { ModalProps } from "./types";

export function Modal({ open, title, children }: ModalProps) {
    if (!open) return null;
    return (
        <View>
            <Text>{title}</Text>
            {children}
        </View>
    );
}
