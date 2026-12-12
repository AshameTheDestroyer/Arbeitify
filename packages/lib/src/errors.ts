export class AppError extends Error {
    readonly code: string;
    readonly status: number;
    readonly details?: unknown;

    constructor(opts: { code: string; message: string; status?: number; details?: unknown }) {
        super(opts.message);
        this.name = "AppError";
        this.code = opts.code;
        this.status = opts.status ?? 400;
        this.details = opts.details;
    }
}
