import { Controller, Get } from "@nestjs/common";
import { apiPaths } from "@arbeitify/dto";

@Controller()
export class HealthController {
    @Get(apiPaths.health.replace(/^\//, ""))
    get() {
        return { ok: true, service: "arbeitify-backend" };
    }
}
