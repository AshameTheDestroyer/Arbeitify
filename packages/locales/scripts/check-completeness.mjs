import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const catalogDir = join(root, "src/catalogs");
const manifest = JSON.parse(readFileSync(join(catalogDir, "manifest.json"), "utf8"));
const catalogs = Object.fromEntries(manifest.languages.map((language) => [language.code, JSON.parse(readFileSync(join(catalogDir, `${language.code}.json`), "utf8"))]));

const base = catalogs[manifest.defaultLanguage];
const baseKeys = [];
for (const [namespace, entries] of Object.entries(base)) {
    for (const key of Object.keys(entries)) {
        baseKeys.push(`${namespace}.${key}`);
    }
}

let failed = false;
for (const language of manifest.languages) {
    if (language.code === manifest.defaultLanguage) {
        continue;
    }
    const tree = catalogs[language.code] ?? {};
    const missing = [];
    for (const path of baseKeys) {
        const dot = path.indexOf(".");
        const namespace = path.slice(0, dot);
        const key = path.slice(dot + 1);
        if (!tree[namespace]?.[key]) {
            missing.push(path);
        }
    }
    const extra = [];
    for (const [namespace, entries] of Object.entries(tree)) {
        for (const key of Object.keys(entries)) {
            const path = `${namespace}.${key}`;
            if (!baseKeys.includes(path)) {
                extra.push(path);
            }
        }
    }
    if (missing.length || extra.length) {
        failed = true;
        console.error(`[${language.code}] missing=${missing.length} extra=${extra.length}`);
        if (missing.length) {
            console.error(`  missing: ${missing.join(", ")}`);
        }
        if (extra.length) {
            console.error(`  extra: ${extra.join(", ")}`);
        }
    } else {
        console.log(`[${language.code}] complete (${baseKeys.length} keys)`);
    }
}

if (failed) {
    process.exit(1);
}
