// The browser keeps the blackboard in memory, so saving is a no-op.
export const mkdirSync = () => undefined, writeFileSync = () => undefined, renameSync = () => undefined;
export const existsSync = () => false, readdirSync = () => [] as string[];
export const readFileSync = () => { throw new Error("no disk in the browser"); };
