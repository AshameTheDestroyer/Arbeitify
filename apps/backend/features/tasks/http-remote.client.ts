import { Injectable } from "@nestjs/common";
import { AppError } from "@arbeitify/lib";
import {
    remoteCapabilitiesSchema,
    remoteEpicListSchema,
    remoteTaskListSchema,
    remoteTaskSchema,
    type PageQuery,
    type RemoteCapabilities,
    type RemoteEpicList,
    type RemoteTask,
    type RemoteTaskList,
    type TaskListQuery,
} from "@arbeitify/dto";

type RemoteAuth = {
    baseUrl: string;
    authType: string;
    token?: string | null;
    headerName?: string | null;
};

@Injectable()
export class HttpRemoteClient {
    private headers(auth: RemoteAuth): Record<string, string> {
        const headers: Record<string, string> = { Accept: "application/json" };
        if (auth.authType === "bearer" && auth.token) {
            headers.Authorization = `Bearer ${auth.token}`;
        } else if (auth.authType === "api_key" && auth.token) {
            headers[auth.headerName || "X-Api-Key"] = auth.token;
        }
        return headers;
    }

    private url(auth: RemoteAuth, path: string, query?: Record<string, string | number | undefined | null>) {
        const base = new URL(path.replace(/^\//, ""), auth.baseUrl.endsWith("/") ? auth.baseUrl : `${auth.baseUrl}/`);
        if (query) {
            for (const [key, value] of Object.entries(query)) {
                if (value === undefined || value === null || value === "") continue;
                base.searchParams.set(key, String(value));
            }
        }
        return base.toString();
    }

    private appendListParams(url: URL, key: string, value: string | string[] | undefined) {
        if (value === undefined) return;
        const values = Array.isArray(value) ? value : [value];
        for (const item of values) {
            url.searchParams.append(key, item);
        }
    }

    async fetchCapabilities(auth: RemoteAuth): Promise<RemoteCapabilities> {
        const res = await fetch(this.url(auth, "capabilities"), { headers: this.headers(auth) });
        if (!res.ok) {
            throw new AppError({ code: "REMOTE_ERROR", message: `Capabilities failed (${res.status})`, status: 502 });
        }
        const json = await res.json();
        return remoteCapabilitiesSchema.parse(json);
    }

    async listEpics(auth: RemoteAuth, page: PageQuery = {}): Promise<RemoteEpicList> {
        const res = await fetch(this.url(auth, "epics", { cursor: page.cursor, limit: page.limit }), {
            headers: this.headers(auth),
        });
        if (!res.ok) {
            throw new AppError({ code: "REMOTE_ERROR", message: `List epics failed (${res.status})`, status: 502 });
        }
        const json = await res.json();
        return remoteEpicListSchema.parse(json);
    }

    async listTasks(auth: RemoteAuth, query: TaskListQuery = {}): Promise<RemoteTaskList> {
        const target = new URL(this.url(auth, "tasks"));
        if (query.cursor) target.searchParams.set("cursor", query.cursor);
        if (query.limit !== undefined) target.searchParams.set("limit", String(query.limit));
        if (query.status) target.searchParams.set("status", query.status);
        if (query.q) target.searchParams.set("q", query.q);
        this.appendListParams(target, "epic_id", query.epic_id);
        const res = await fetch(target.toString(), { headers: this.headers(auth) });
        if (!res.ok) {
            throw new AppError({ code: "REMOTE_ERROR", message: `List tasks failed (${res.status})`, status: 502 });
        }
        const json = await res.json();
        return remoteTaskListSchema.parse(json);
    }

    async getTask(auth: RemoteAuth, taskId: string): Promise<RemoteTask> {
        const res = await fetch(this.url(auth, `tasks/${taskId}`), { headers: this.headers(auth) });
        if (!res.ok) {
            throw new AppError({ code: "REMOTE_ERROR", message: `Get task failed (${res.status})`, status: 502 });
        }
        const json = (await res.json()) as { task?: unknown };
        return remoteTaskSchema.parse(json.task ?? json);
    }

    async createEpic(auth: RemoteAuth, body: { title: string; description?: string }) {
        const res = await fetch(this.url(auth, "epics"), {
            method: "POST",
            headers: { ...this.headers(auth), "Content-Type": "application/json" },
            body: JSON.stringify(body),
        });
        if (!res.ok) {
            throw new AppError({ code: "REMOTE_ERROR", message: `Create epic failed (${res.status})`, status: 502 });
        }
        return (await res.json()) as { epic?: unknown };
    }

    async createTask(auth: RemoteAuth, body: unknown) {
        const res = await fetch(this.url(auth, "tasks"), {
            method: "POST",
            headers: { ...this.headers(auth), "Content-Type": "application/json" },
            body: JSON.stringify(body),
        });
        if (!res.ok) {
            throw new AppError({ code: "REMOTE_ERROR", message: `Create task failed (${res.status})`, status: 502 });
        }
        const json = (await res.json()) as { task?: unknown };
        return remoteTaskSchema.parse(json.task ?? json);
    }

    async updateTask(auth: RemoteAuth, taskId: string, body: unknown) {
        const res = await fetch(this.url(auth, `tasks/${taskId}`), {
            method: "PATCH",
            headers: { ...this.headers(auth), "Content-Type": "application/json" },
            body: JSON.stringify(body),
        });
        if (!res.ok) {
            throw new AppError({ code: "REMOTE_ERROR", message: `Update task failed (${res.status})`, status: 502 });
        }
        const json = (await res.json()) as { task?: unknown };
        return remoteTaskSchema.parse(json.task ?? json);
    }

    async patchStatus(auth: RemoteAuth, taskId: string, status: string) {
        return this.updateTask(auth, taskId, { status });
    }

    async patchSubtasks(auth: RemoteAuth, taskId: string, subtasks: unknown) {
        return this.updateTask(auth, taskId, { subtasks });
    }

    async uploadAttachment(auth: RemoteAuth, taskId: string, form: FormData) {
        const headers = this.headers(auth);
        delete headers["Content-Type"];
        const res = await fetch(this.url(auth, `tasks/${taskId}/attachments`), {
            method: "POST",
            headers,
            body: form,
        });
        if (!res.ok) {
            throw new AppError({ code: "REMOTE_ERROR", message: `Upload attachment failed (${res.status})`, status: 502 });
        }
        return (await res.json()) as { attachment?: unknown };
    }

    async deleteAttachment(auth: RemoteAuth, taskId: string, attachmentId: string) {
        const res = await fetch(this.url(auth, `tasks/${taskId}/attachments/${attachmentId}`), {
            method: "DELETE",
            headers: this.headers(auth),
        });
        if (!res.ok) {
            throw new AppError({ code: "REMOTE_ERROR", message: `Delete attachment failed (${res.status})`, status: 502 });
        }
    }

    authFromProject(project: any): RemoteAuth {
        if (!project.httpBaseUrl) {
            throw new AppError({ code: "VALIDATION", message: "Project has no http_base_url", status: 400 });
        }
        return {
            baseUrl: project.httpBaseUrl,
            authType: project.httpAuthType ?? "none",
            token: project.httpAuthToken,
            headerName: project.httpAuthHeader,
        };
    }
}
