// node web/build.mjs  ->  web/site/engine.js (the real engine, bundled for the browser)
import { build } from "esbuild";
import { fileURLToPath } from "url";
const here = fileURLToPath(new URL(".", import.meta.url));
await build({
  entryPoints: [here + "engine.ts"], bundle: true, format: "esm", target: "es2020", minify: true,
  outfile: here + "site/engine.js", logLevel: "info",
  define: { "process.env.CLAUDE_PROJECT_DIR": '"/matter"', "process.env.BLACKBOARD_MCP_OUTPUT": '"json"' },
  alias: { "fs/promises": here + "shims/fs-promises.ts", fs: here + "shims/fs.ts", path: here + "shims/path.ts", crypto: here + "shims/crypto.ts", zlib: here + "shims/zlib.ts" },
});
