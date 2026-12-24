// An in-memory folder standing in for the project on disk. The engine reads it through fs/promises.
export const ROOT = "/matter";
export const files = new Map<string, string>();
export function writeFile(rel: string, text: string) { files.set(`${ROOT}/${rel}`, text); }
