import { SignalHigh, SignalLow, SignalMedium } from "lucide-react";
import type { ReactNode } from "react";

export type Priority = "High" | "Medium" | "Low";

export function priorityLabel(priority: string): Priority {
    if (priority === "High" || priority === "Low") return priority;
    return "Medium";
}

export function PriorityIcon({ priority, title }: { priority: string; title?: string }) {
    const p = priorityLabel(priority);
    const tip = title ?? p;
    const Icon = p === "High" ? SignalHigh : p === "Low" ? SignalLow : SignalMedium;
    return (
        <span className="af-priority" data-priority={p.toLowerCase()} title={tip} aria-label={tip}>
            <Icon size={15} strokeWidth={2.5} aria-hidden />
        </span>
    );
}

export function subtaskProgress(subtasks: { done: boolean }[]): ReactNode {
    const total = subtasks.length;
    const done = subtasks.filter((s) => s.done).length;
    if (total === 0) return null;
    return (
        <span className="af-chip" title={`${done}/${total} subtasks`}>
            {done}/{total}
        </span>
    );
}
