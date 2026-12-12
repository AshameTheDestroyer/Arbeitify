import { Text, View } from "react-native";
import type { ChecklistComboboxProps } from "./types";

export function ChecklistCombobox({ label }: ChecklistComboboxProps) {
    return (
        <View>
            <Text>{label}</Text>
        </View>
    );
}
