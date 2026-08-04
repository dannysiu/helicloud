import { readFile, writeFile } from "node:fs/promises";

const workerPath = new URL("../dist/server/index.js", import.meta.url);
const wranglerPath = new URL("../dist/server/wrangler.json", import.meta.url);

const staticWorker = `const worker = {
  fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
};

export default worker;
`;

await writeFile(workerPath, staticWorker);

const wrangler = JSON.parse(await readFile(wranglerPath, "utf8"));
wrangler.compatibility_flags = [];
await writeFile(wranglerPath, `${JSON.stringify(wrangler)}\n`);
