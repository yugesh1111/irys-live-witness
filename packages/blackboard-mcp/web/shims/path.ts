const norm = (p: string) => { const out: string[] = []; for (const s of p.split("/")) { if (!s || s === ".") continue; if (s === "..") out.pop(); else out.push(s); } return "/" + out.join("/"); };
export const sep = "/";
export const isAbsolute = (p: string) => p.startsWith("/");
export const join = (...p: string[]) => { const j = p.filter(Boolean).join("/"); return j.startsWith("/") ? norm(j) : norm(j).slice(1) || "."; };
export const resolve = (...p: string[]) => { let r = ""; for (const s of p) r = s.startsWith("/") ? s : `${r}/${s}`; return norm(r || "/"); };
export const relative = (from: string, to: string) => { const a = resolve(from).split("/").filter(Boolean), b = resolve(to).split("/").filter(Boolean); let i = 0; while (i < a.length && a[i] === b[i]) i++; return [...a.slice(i).map(() => ".."), ...b.slice(i)].join("/"); };
export const basename = (p: string) => p.split("/").filter(Boolean).pop() ?? "";
export const dirname = (p: string) => { const s = p.split("/"); s.pop(); return s.join("/") || "/"; };
export default { sep, isAbsolute, join, resolve, relative, basename, dirname };
