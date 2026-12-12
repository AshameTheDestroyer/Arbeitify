export type BoardGrouping = "tasks" | "epics" | "sprints";

export type BoardQueryState = {
    q: string;
    epic: string[];
    sprint: string[];
    label: string[];
    assignee: string[];
    view: BoardGrouping;
};

const VIEW_VALUES = new Set<BoardGrouping>(["tasks", "epics", "sprints"]);

function listParam(params: URLSearchParams, key: string): string[] {
    return params.getAll(key).map((value) => value.trim()).filter(Boolean);
}

export function parseBoardQuery(params: URLSearchParams): BoardQueryState {
    const viewRaw = params.get("view") ?? "tasks";
    const view = VIEW_VALUES.has(viewRaw as BoardGrouping) ? (viewRaw as BoardGrouping) : "tasks";
    return {
        q: params.get("q")?.trim() ?? "",
        epic: listParam(params, "epic"),
        sprint: listParam(params, "sprint"),
        label: listParam(params, "label"),
        assignee: listParam(params, "assignee"),
        view,
    };
}

export function boardQueryString(state: BoardQueryState, base?: URLSearchParams): string {
    const params = new URLSearchParams();
    if (base) {
        for (const [key, value] of base.entries()) {
            if (key === "q" || key === "view" || key === "epic" || key === "sprint" || key === "label" || key === "assignee") {
                continue;
            }
            params.append(key, value);
        }
    }
    if (state.q.trim()) params.set("q", state.q.trim());
    if (state.view !== "tasks") params.set("view", state.view);
    for (const id of state.epic) params.append("epic", id);
    for (const id of state.sprint) params.append("sprint", id);
    for (const id of state.label) params.append("label", id);
    for (const id of state.assignee) params.append("assignee", id);
    return params.toString();
}

export function sameBoardQuery(a: BoardQueryState, b: BoardQueryState): boolean {
    const sameList = (left: string[], right: string[]) =>
        left.length === right.length && left.every((value, index) => value === right[index]);
    return (
        a.q === b.q &&
        a.view === b.view &&
        sameList(a.epic, b.epic) &&
        sameList(a.sprint, b.sprint) &&
        sameList(a.label, b.label) &&
        sameList(a.assignee, b.assignee)
    );
}
