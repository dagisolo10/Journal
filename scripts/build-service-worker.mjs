import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const isDev = process.argv.includes("--dev");

let version = process.env.NEXT_PUBLIC_PWA_VERSION?.trim();

if (!version && isDev) {
    version = `dev-${Date.now()}`;
}

if (!version) {
    try {
        version = readFileSync(join(root, ".next", "BUILD_ID"), "utf8").trim();
    } catch {
        // No build ID available (e.g. before the first build).
    }
}

if (!version) version = "dev";

const templatePath = join(root, "scripts", "service-worker.template.js");
const outputPath = join(root, "public", "service-worker.js");
const template = readFileSync(templatePath, "utf8");

writeFileSync(outputPath, template.replaceAll("__PWA_VERSION__", version));

console.log(`PWA service worker version: ${version}`);
