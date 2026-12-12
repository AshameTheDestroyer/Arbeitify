export type BoardFoldState = {
    columns: string[];
    lanes: string[];
};

function foldKey(projectId: string) {
    return `arbeitify.board.fold.${projectId}`;
}

export function loadBoardFold(projectId: string): BoardFoldState {
    if (typeof window === "undefined") return { columns: [], lanes: [] };
    try {
        const raw = window.localStorage.getItem(foldKey(projectId));
        if (!raw) return { columns: [], lanes: [] };
        const parsed = JSON.parse(raw) as Partial<BoardFoldState>;
        return {
            columns: Array.isArray(parsed.columns) ? parsed.columns.filter((id) => typeof id === "string") : [],
            lanes: Array.isArray(parsed.lanes) ? parsed.lanes.filter((id) => typeof id === "string") : [],
        };
    } catch {
        return { columns: [], lanes: [] };
    }
}

export function saveBoardFold(projectId: string, state: BoardFoldState) {
    if (typeof window === "undefined") return;
    try {
        window.localStorage.setItem(foldKey(projectId), JSON.stringify(state));
    } catch {}
}
