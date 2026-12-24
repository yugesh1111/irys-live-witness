import { files, ROOT } from "./vfs";
export async function readFile(path: string, _enc?: string): Promise<string> {
  const t = files.get(path);
  if (t === undefined) throw new Error(`ENOENT: ${path}`);
  return t;
}
export async function readdir(dir: string, _opts?: unknown) {
  const d = dir.replace(/\/+$/, "") || ROOT;
  const names = new Map<string, boolean>();
  for (const p of files.keys()) {
    if (!p.startsWith(d + "/")) continue;
    const rest = p.slice(d.length + 1), i = rest.indexOf("/");
    if (i < 0) names.set(rest, false); else names.set(rest.slice(0, i), true);
  }
  return [...names].map(([name, isDir]) => ({ name, isDirectory: () => isDir, isFile: () => !isDir }));
}
