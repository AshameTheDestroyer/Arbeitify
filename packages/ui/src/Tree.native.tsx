import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useInkTheme } from "./theme-context";
import type { TreeNode, TreeProps } from "./types";

function TreeBranch({ node, depth, selectedId, onSelect }: { node: TreeNode; depth: number; selectedId?: string | null; onSelect?: (id: string) => void }) {
    const { palette, shades, accentContrast } = useInkTheme();
    const hasChildren = !!node.children?.length;
    const [open, setOpen] = useState(depth < 1);
    const selected = node.id === selectedId;

    return (
        <View>
            <View style={[styles.row, { paddingStart: depth * 14 }]}>
                {hasChildren ? (
                    <Pressable onPress={() => setOpen((current) => !current)} style={styles.toggle} accessibilityRole="button">
                        <Text style={{ color: palette.ink, fontWeight: "800" }}>{open ? "▾" : "▸"}</Text>
                    </Pressable>
                ) : (
                    <View style={styles.toggle} />
                )}
                <Pressable
                    onPress={() => onSelect?.(node.id)}
                    style={[
                        styles.label,
                        {
                            backgroundColor: selected ? shades.main : "transparent",
                            borderColor: selected ? palette.line : "transparent",
                        },
                    ]}
                >
                    <Text style={{ color: selected ? accentContrast : palette.ink, fontWeight: "700" }}>{node.label}</Text>
                </Pressable>
            </View>
            {hasChildren && open ? node.children!.map((child) => <TreeBranch key={child.id} node={child} depth={depth + 1} selectedId={selectedId} onSelect={onSelect} />) : null}
        </View>
    );
}

export function Tree({ nodes, selectedId, onSelect, ariaLabel }: TreeProps) {
    return (
        <View accessibilityRole="summary" accessibilityLabel={ariaLabel}>
            {nodes.map((node) => (
                <TreeBranch key={node.id} node={node} depth={0} selectedId={selectedId} onSelect={onSelect} />
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
    },
    toggle: {
        width: 22,
        height: 22,
        alignItems: "center",
        justifyContent: "center",
    },
    label: {
        borderWidth: 2,
        borderRadius: 6,
        paddingHorizontal: 8,
        paddingVertical: 6,
    },
});
