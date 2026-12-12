import { ensureDatabaseRunning } from "./postgres-service.mjs";

try {
    const service = ensureDatabaseRunning();
    console.log(`Database ready (${service})`);
} catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
}
