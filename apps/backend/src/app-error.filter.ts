import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from "@nestjs/common";
import { AppError } from "@arbeitify/lib";
import type { Response } from "express";

@Catch()
export class AppErrorFilter implements ExceptionFilter {
    catch(exception: unknown, host: ArgumentsHost) {
        const res = host.switchToHttp().getResponse<Response>();
        if (exception instanceof AppError) {
            res.status(exception.status).json({
                error: {
                    code: exception.code,
                    message: exception.message,
                    details: exception.details ?? null,
                },
            });
            return;
        }
        if (exception instanceof HttpException) {
            const status = exception.getStatus();
            const body = exception.getResponse();
            res.status(status).json({
                error: {
                    code: "HTTP_ERROR",
                    message: typeof body === "string" ? body : ((body as { message?: string }).message ?? exception.message),
                    details: typeof body === "object" ? body : null,
                },
            });
            return;
        }
        console.error(exception);
        res.status(500).json({
            error: {
                code: "UNKNOWN",
                message: "Internal server error",
                details: null,
            },
        });
    }
}
