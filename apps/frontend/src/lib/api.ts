const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3011";

export class ApiError extends Error {
    code: string;
    status: number;
    constructor(code: string, message: string, status: number) {
        super(message);
        this.code = code;
        this.status = status;
    }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
    const headers = new Headers(init.headers);
    if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
    }
    const res = await fetch(`${API_URL}${path}`, {
        ...init,
        headers,
        credentials: "include",
    });
    const text = await res.text();
    const data = text ? JSON.parse(text) : null;
    if (!res.ok) {
        throw new ApiError(data?.error?.code ?? "UNKNOWN", data?.error?.message ?? res.statusText, res.status);
    }
    return data as T;
}

export function apiUrl(path: string) {
    if (path.startsWith("http")) {
        return path;
    }
    return `${API_URL}${path}`;
}
