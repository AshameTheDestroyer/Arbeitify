export const DEFAULT_PROJECT_STATUSES = [
    { key: "todo", name: "To do", color: "#5A5044", position: 0, isDone: false },
    { key: "in_progress", name: "In progress", color: "#039BE5", position: 1, isDone: false },
    { key: "done", name: "Done", color: "#43A047", position: 2, isDone: true },
    { key: "blocked", name: "Blocked", color: "#E53935", position: 3, isDone: false },
] as const;
