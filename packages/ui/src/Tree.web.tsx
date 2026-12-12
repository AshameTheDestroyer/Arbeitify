"use client";

import { useState } from "react";
import type { TreeNode, TreeProps } from "./types";

function TreeBranch({ node, depth, selectedId, onSelect }: { node: TreeNode; depth: number; selectedId?: string | null; onSelect?: (id: string) => void }) {
    const hasChildren = !!node.children?.length;
    const [open, setOpen] = useState(depth < 1);
    const selected = node.id === selectedId;

    return (
        <li className="ink-tree-item">
            <div className="ink-tree-row" style={{ paddingInlineStart: `${depth * 0.85}rem` }}>
                {hasChildren ? (
                    <button type="button" className="ink-tree-toggle" aria-expanded={open} aria-label={open ? "Collapse" : "Expand"} onClick={() => setOpen((current) => !current)}>
                        {open ? "▾" : "▸"}
                    </button>
                ) : (
                    <span className="ink-tree-toggle-spacer" aria-hidden />
                )}
                <button type="button" className="ink-tree-label" data-selected={selected ? "true" : undefined} onClick={() => onSelect?.(node.id)}>
                    {node.label}
                </button>
            </div>
            {hasChildren && open ? (
                <ul className="ink-tree-list" role="group">
                    {node.children!.map((child) => (
                        <TreeBranch key={child.id} node={child} depth={depth + 1} selectedId={selectedId} onSelect={onSelect} />
                    ))}
                </ul>
            ) : null}
        </li>
    );
}

export function Tree({ nodes, selectedId, onSelect, ariaLabel }: TreeProps) {
    return (
        <ul className="ink-tree" role="tree" aria-label={ariaLabel}>
            {nodes.map((node) => (
                <TreeBranch key={node.id} node={node} depth={0} selectedId={selectedId} onSelect={onSelect} />
            ))}
        </ul>
    );
}
