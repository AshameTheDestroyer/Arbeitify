import { ensureDatabaseStopped } from "./postgres-service.mjs";

try {
    const service = ensureDatabaseStopped();
    console.log(`Database stopped (${service})`);
} catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
}
