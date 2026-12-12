import { Text, View } from "react-native";
import type { FileButtonProps } from "./types";

export function FileButton({ label }: FileButtonProps) {
    return (
        <View>
            <Text>{label}</Text>
        </View>
    );
}
