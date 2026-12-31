/**
 * Where Live Witness gets source files from, and how it hears that one changed.
 *
 * Noticing a change and reading a file are not Live Witness's job. Its job starts after that: working out
 * which facts, deadlines and advice the change reaches. So both sit behind this interface.
 * - disk (default): reads the file and compares it. Nothing to install.
 * - atlas: Latent Atlas says what changed and serves the text. See atlas.ts.
 */
import { join } from "path";
import { PROJECT_DIR } from "./store.js";
import { readText } from "./filetext.js";

export interface SourceProvider {
  readonly name: string;
  /** Text of a project file, by project-relative path. Throws an error with code ENOENT if the file is gone. */
  read(path: string): Promise<string>;
  /** Where the provider's change history stands now, or undefined if it can't vouch for this file. */
  mark?(path: string): Promise<string | undefined>;
  /**
   * Which of these files changed since a mark. `changed` is undefined when the provider can't tell,
   * which never means "nothing changed": the caller then reads the files and compares.
   */
  changesSince?(mark: string, paths: string[]): Promise<{ mark?: string; changed?: Set<string> }>;
}

export const disk: SourceProvider = {
  name: "disk",
  read: path => /\.pdf$/i.test(path)
    ? Promise.reject(new Error("reading PDFs needs Latent Atlas (BLACKBOARD_SOURCES=atlas)"))
    : readText(join(PROJECT_DIR, path)),
};

let current: SourceProvider = disk;
export const sources = () => current;
export function useSources(p: SourceProvider): void { current = p; }
